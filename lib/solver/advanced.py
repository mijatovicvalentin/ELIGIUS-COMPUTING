"""Convert a restricted mathematical syntax to SymPy objects, with no user eval."""
import ast
import json
import re
import sympy as sp
from sympy.integrals.transforms import IntegralTransform

FUNCTIONS = {name: getattr(sp, name) for name in (
    'sin cos tan asin acos atan sinh cosh tanh exp log sqrt Abs gamma erf '
    'besselj bessely airyai airybi cosh factorial DiracDelta Heaviside'
).split()}
FUNCTIONS.update(ln=sp.log, abs=sp.Abs)
CONSTANTS = dict(pi=sp.pi, e=sp.E, i=sp.I, oo=sp.oo)
BINARY = {ast.Add:sp.Add, ast.Sub:lambda a,b:a-b, ast.Mult:sp.Mul,
          ast.Div:lambda a,b:a/b, ast.Pow:sp.Pow}


def build(node, env):
    if isinstance(node, ast.Name) and re.fullmatch('[a-zA-Z][a-zA-Z0-9_]{0,20}',node.id):
        return env.get(node.id, CONSTANTS.get(node.id,sp.Symbol(node.id)))
    if isinstance(node, ast.Constant) and type(node.value) in (float,int):
        return sp.Rational(str(node.value))
    if isinstance(node, ast.UnaryOp) and isinstance(node.op,(ast.USub,ast.UAdd)):
        value=build(node.operand,env)
        return -value if isinstance(node.op,ast.USub) else value
    if isinstance(node, ast.BinOp) and type(node.op) in BINARY:
        left,right=build(node.left,env),build(node.right,env)
        if isinstance(node.op,ast.Pow) and right.is_number and abs(right)>1000:
            raise ValueError('Reduce the exponent to 1000 or less.')
        return BINARY[type(node.op)](left,right)
    if isinstance(node,ast.Call) and isinstance(node.func,ast.Name) and node.func.id in FUNCTIONS and not node.keywords:
        args=[build(v,env) for v in node.args]
        if node.func.id=='factorial' and (not args or not args[0].is_Integer or abs(args[0])>500):
            raise ValueError('Use an integer factorial argument up to 500.')
        return FUNCTIONS[node.func.id](*args)
    if isinstance(node,ast.List):
        return [build(v,env) for v in node.elts]
    raise ValueError('Use explicit multiplication, standard functions and simple variable names.')


def parse(text,env):
    tree=ast.parse(text.strip().replace('^','**'),mode='eval')
    if sum(1 for _ in ast.walk(tree))>250:
        raise ValueError('Use a smaller expression.')
    return tree.body


def solve_advanced(source,precision,sig):
    if len(source)>1000:
        raise ValueError('Limit input to 1000 characters.')
    source=source.strip()
    steps=[]
    def step(title, *equations, text='', check=False):
        steps.append(dict(title=title,math=list(equations),text=text,check=check))
    tex=sp.latex
    domain='Calculus'

    if source.startswith('dsolve('):
        domain='Differential Equations'
        title='Symbolic ODE'
        body,var=source[7:-1].rsplit(',',1)
        var=var.strip()
        if not re.fullmatch('[a-zA-Z]',var) or var in ['y','e','i']:
            raise ValueError('Use dsolve(equation, x) with y as the dependent variable.')
        x=sp.Symbol(var)
        y=sp.Function('y')(x)
        env={'y':y,var:x}
        for order in range(5,0,-1):
            env['deriv'+str(order)]=sp.diff(y,x,order)
            body=body.replace("y"+"'"*order,'deriv'+str(order))
        lhs,rhs=body.split('=')
        residual=build(parse(lhs,env),env)-build(parse(rhs,env),env)
        preview=tex(residual)+'=0'
        step('Collect terms',preview)
        methods=sp.classify_ode(residual,y)
        if not methods:
            raise ValueError('No supported solution method for this ODE.')
        step('Classify the equation',text=methods[0].replace('_',' '))
        result=sp.dsolve(residual,y)
        if isinstance(result,sp.Equality) and result.lhs==y and not result.has(sp.Order):
            ok,res=sp.checkodesol(residual,result,func=y,solve_for_func=False)
            if ok:
                step('Verify by substitution',tex(res)+'=0',check=True)
    else:
        call=parse(source,{})
        if not isinstance(call,ast.Call) or not isinstance(call.func,ast.Name) or call.keywords:
            raise ValueError('Enter an operation, for example series(sin(x), x, 0, 6).')
        op=call.func.id
        args=[build(node,{}) for node in call.args]
        f=args[0]
        if op=='integrate':
            x=args[1]
            if len(args) not in [2,4]:
                raise ValueError('Use integrate(f, x) or integrate(f, x, lower, upper).')
            integral=sp.Integral(f,x if len(args)==2 else tuple(args[1:]))
            title='Symbolic integral'
            preview=tex(integral)
            step('Set up the integral',preview)
            primitive=sp.integrate(f,x)
            if not primitive.has(sp.Integral):
                step('Find an antiderivative','F('+tex(x)+')='+tex(primitive))
            if len(args)==4:
                step('Evaluate with endpoint limits',tex(args[2])+r'\le '+tex(x)+r'\le '+tex(args[3]),text='Use one-sided limits at improper bounds.')
                result=integral.doit()
            else:
                result=primitive+sp.Symbol('C')
        elif op=='series':
            f,x,a,n=args
            if not n.is_Integer or not 1<=n<=40:
                raise ValueError('Use an expansion order between 1 and 40.')
            title='Local series expansion'
            preview=tex(f)+r',\quad '+tex(x)+r'\to '+tex(a)
            step('Specify the expansion point',preview)
            result=sp.series(f,x,a,int(n))
            step('Collect powers below order '+str(n),tex(result.removeO().expand()))
        elif op in ['tensor','rref','eigenvals','hessian','jacobian','det','inv']:
            domain='Linear Algebra'
            title={'tensor':'Tensor product','rref':'Reduced row echelon form','eigenvals':'Eigenvalues','hessian':'Hessian matrix','jacobian':'Jacobian matrix','det':'Symbolic determinant','inv':'Symbolic inverse'}[op]
            if op in ['hessian','jacobian']:
                x=args[1]
                vec=sp.Matrix([f]) if op=='hessian' else sp.Matrix(f)
                preview=tex(vec)+r',\quad '+tex(x)
                derivative=vec.jacobian(x)
                step('Evaluate first partial derivatives',tex(derivative))
                result=derivative.jacobian(x) if op=='hessian' else derivative
            else:
                m=sp.Matrix(f)
                preview=tex(m)
                step('Identify the matrix',preview,text=str(m.rows)+' rows and '+str(m.cols)+' columns')
                if op=='tensor':
                    b=sp.Matrix(args[1])
                    if m.rows*m.cols*b.rows*b.cols>144:
                        raise ValueError('Use smaller factors for the tensor product.')
                    preview+=r'\otimes '+tex(b)
                    step('Replace each entry by a scaled block',r'C_{ij}=a_{ij}B',tex(b))
                    result=sp.kronecker_product(m,b)
                elif op=='rref':
                    result,pivots=m.rref()
                    step('Identify pivot columns',tex([i+1 for i in pivots]))
                elif op=='eigenvals':
                    step('Form the characteristic polynomial',tex(m.charpoly().as_expr())+'=0')
                    result=sp.Tuple(*[v for v,count in m.eigenvals().items() for _ in range(count)])
                elif op=='inv':
                    step('Check invertibility',r'\det A='+tex(m.det()))
                    result=m.inv()
                else:
                    result=m.det()
        elif op in ['laplace','inverse_laplace','fourier']:
            f,x,s=args
            domain='Differential Equations'
            title=op.replace('_',' ').title()+' transform'
            obj={'laplace':sp.LaplaceTransform,'inverse_laplace':sp.InverseLaplaceTransform,'fourier':sp.FourierTransform}[op]
            transform=obj(f,x,s,None) if op=='inverse_laplace' else obj(f,x,s)
            preview=tex(transform)
            step('Set up the transform',preview)
            if op!='inverse_laplace':
                step('Apply the integral definition',tex(transform.rewrite(sp.Integral)))
            result=transform.doit(noconds=True)
        elif op in ['diff','limit','simplify','factor','expand','solve']:
            title=op.title()
            preview=tex(f)
            step('Identify the expression',preview)
            result=getattr(sp,op)(*args)
        else:
            raise ValueError('Unsupported SymPy operation. See the advanced examples.')
    if isinstance(result,sp.Basic) and result.has(sp.Integral,IntegralTransform,sp.nan,sp.zoo):
        raise ValueError('The operation returned an unevaluated or undefined expression.')
    step('Simplify the result',tex(result))
    out=dict(title=title,domain=domain,steps=steps,preview=preview,result=tex(result))
    if isinstance(result,sp.Expr) and result.is_number and result.is_finite and result.is_real:
        val=result.evalf(precision+8)
        out['decimal']=format(val,'.'+str(precision)+('g' if sig else 'f')) if val else '0'
    return json.dumps(out)
