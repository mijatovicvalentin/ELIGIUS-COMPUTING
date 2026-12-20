import type { Domain, Formula } from "./types";
const source = String.raw`#Algebra|Algebra
Quadratic formula|x=\frac{-b\pm\sqrt{b^2-4ac}}{2a}|a, b, c coefficients, x root|a ≠ 0|ax^2+bx+c=0|solve(a*x^2+b*x+c=0,x)
Slope-intercept form|y=mx+b|x, y coordinates, m slope, b intercept|Nonvertical line|b=y-mx|y=m*x+b
Difference of squares|a^2-b^2=(a-b)(a+b)|a, b scalar values|Commuting factors|a^2=(a-b)(a+b)+b^2|factor(a^2-b^2)
Binomial square|(a+b)^2=a^2+2ab+b^2|a, b scalar values|Commuting factors|2ab=(a+b)^2-a^2-b^2|expand((a+b)^2)
Geometric series|S=a\frac{1-r^n}{1-r}|S sum, a first term, r ratio, n count|r ≠ 1, n positive integer|a=S\frac{1-r}{1-r^n}|S=a*(1-r^n)/(1-r)
Arithmetic progression|u=a+(n-1)d|u term, a first value, n index, d difference|Constant difference|d=\frac{u-a}{n-1}|u=a+(n-1)*d
Logarithm base change|\log_b x=\frac{\ln x}{\ln b}|b base, x argument, y logarithm|x, b positive, b ≠ 1|x=b^y|y=log(x)/log(b)
Exponential growth|N=N_0e^{rt}|N, N₀ counts, r rate (s⁻¹), t time (s)|Constant fractional rate|r=\frac{\ln(N/N_0)}{t}|N=N0*exp(r*t)
#Trigonometry|Algebra
Pythagorean identity|\sin^2 x+\cos^2 x=1|x angle (rad)|Real angles|\sin^2 x=1-\cos^2 x|simplify(sin(x)^2+cos(x)^2)
Sine double angle|\sin(2x)=2\sin x\cos x|x angle (rad)|Real angles|\sin x\cos x=\frac12\sin(2x)|y=sin(2*x)
Cosine double angle|\cos(2x)=2\cos^2 x-1|x angle (rad)|Real angles|\cos^2 x=\frac{1+\cos(2x)}2|y=2*cos(x)^2-1
Law of cosines|c^2=a^2+b^2-2ab\cos C|a, b, c sides (m), C included angle (rad)|Euclidean triangle|\cos C=\frac{a^2+b^2-c^2}{2ab}|c=sqrt(a^2+b^2-2*a*b*cos(C))
Law of sines|\frac a{\sin A}=\frac b{\sin B}|a, b sides (m), A, B opposite angles (rad)|Nondegenerate triangle|a=b\frac{\sin A}{\sin B}|a=b*sin(A)/sin(B)
Tangent ratio|\tan x=\frac{\sin x}{\cos x}|x angle (rad)|cos x ≠ 0|\sin x=\cos x\tan x|y=tan(x)
Triangle area|S=\tfrac12 ab\sin C|S area (m²), a, b sides (m), C angle (rad)|Included angle C|\sin C=\frac{2S}{ab}|S=a*b*sin(C)/2
#Calculus|Calculus
Power rule|\frac{d}{dx}x^n=nx^{n-1}|x variable, n constant exponent|Where the real power is differentiable|\int nx^{n-1}dx=x^n+C|diff(x^n,x)
Product rule|(uv)'=u'v+uv'|u, v differentiable functions|Common independent variable|u'v=(uv)'-uv'|diff(x^2*sin(x),x)
Quotient rule|\left(\frac uv\right)'=\frac{u'v-uv'}{v^2}|u numerator, v denominator|v ≠ 0, both differentiable|u'v=v^2(u/v)'+uv'|diff(sin(x)/x,x)
Chain rule|\frac{dy}{dx}=\frac{dy}{du}\frac{du}{dx}|y outer function, u inner function, x variable|Differentiable composition|\frac{dy}{du}=\frac{dy/dx}{du/dx}|diff(sin(x^2),x)
Power integral|\int x^n dx=\frac{x^{n+1}}{n+1}+C|n exponent, x variable, C constant|n ≠ −1 on a real domain|x^{n+1}=(n+1)(F-C)|integrate(x^n,x)
Integration by parts|\int u\,dv=uv-\int v\,du|u, v differentiable functions|Integrable derivatives|\int v\,du=uv-\int u\,dv|integrate(x*sin(x),x)
Fundamental theorem|\int_a^b f(x)dx=F(b)-F(a)|a, b bounds, F antiderivative of f|Continuous f|F(b)=F(a)+\int_a^b f(x)dx|integrate(x^2,x,0,1)
Exponential derivative|\frac{d}{dx}e^{ax}=ae^{ax}|a constant, x variable|Fixed a|\int e^{ax}dx=e^{ax}/a+C|diff(exp(a*x),x)
Logarithmic derivative|\frac{d}{dx}\ln x=\frac1x|x argument|x > 0|\int dx/x=\ln x+C|diff(log(x),x)
Sinc limit|\lim_{x\to0}\frac{\sin x}{x}=1|x angle (rad)|Radians near zero|\sin x\sim x|limit(sin(x)/x,x,0)
#Vector calculus|Calculus
Gradient|\nabla f=(f_x,f_y,f_z)|f scalar field, x,y,z coordinates (m)|Cartesian, differentiable|f_x=\nabla f\cdot\hat x|diff(x^2+y^2+z^2,x)
Divergence|\nabla\cdot F=P_x+Q_y+R_z|P,Q,R field components, subscripts partials|Cartesian coordinates|P_x=\nabla\cdot F-Q_y-R_z|diff(x^2,x)
Planar curl|\omega=Q_x-P_y|P,Q velocity (m/s), ω vorticity (s⁻¹)|Planar differentiable flow|Q_x=\omega+P_y|diff(2*x,x)
Laplacian|\nabla^2 f=f_{xx}+f_{yy}+f_{zz}|f scalar, x,y,z lengths (m)|Twice differentiable Cartesian field|f_{xx}=\nabla^2 f-f_{yy}-f_{zz}|diff(x^3,x,2)
Directional derivative|D_u f=\nabla f\cdot u|u unit vector, f scalar field, θ angle (rad)|Differentiable f|D_u f=\lVert\nabla f\rVert\cos\theta|dot([2,3],[0.6,0.8])
#Linear algebra|Linear Algebra
Two by two determinant|D=ad-bc|a,b,c,d matrix entries, D determinant|Rows (a,b) and (c,d)|d=(D+bc)/a|det([2,1;5,3])
Two by two inverse|A^{-1}=\frac{1}{ad-bc}\begin{bmatrix}d&-b\\-c&a\end{bmatrix}|A matrix with rows (a,b), (c,d)|ad − bc ≠ 0|AA^{-1}=I|inv([2,1;5,3])
Trace|\mathrm{tr}(A)=\sum_i A_{ii}|A square matrix, i diagonal index|Square matrices|\mathrm{tr}(A)=\sum_i\lambda_i|trace([2,1;5,3])
Dot product|u\cdot v=\lVert u\rVert\lVert v\rVert\cos\theta|u,v vectors, θ angle (rad)|Real Euclidean space|\cos\theta=\frac{u\cdot v}{\lVert u\rVert\lVert v\rVert}|dot([1,2,3],[4,5,6])
Cross product|u\times v=\lVert u\rVert\lVert v\rVert\sin\theta\,\hat n|u,v vectors, n unit normal, θ angle (rad)|Oriented 3D space|v\times u=-u\times v|cross([1,2,3],[4,5,6])
Euclidean norm|\lVert v\rVert=\sqrt{\sum_i v_i^2}|v real vector, i component index|Finite dimension|\lVert v\rVert^2=v\cdot v|norm([3,4])
Linear system|Ax=b|A coefficient matrix, b data, x solution|Square nonsingular A for unique solution|x=A^{-1}b|lusolve([2,1;1,3],[3,4])
#ODEs and PDEs|Differential Equations
Exponential decay|y'=-ky|y amplitude, k rate (s⁻¹), t time (s)|Constant k > 0|y=y_0e^{-kt}|y' + 2y = 0, y(0)=1
Harmonic oscillator|y''+\omega^2 y=0|y displacement (m), ω frequency (rad/s), t time (s)|No damping or driving|y=A\cos\omega t+B\sin\omega t|y'' + 4y = 0, y(0)=1, y'(0)=0
Damped oscillator|my''+by'+ky=0|m mass (kg), b drag (kg/s), k stiffness (N/m), y displacement (m)|Linear damping, free response|y''=-(by'+ky)/m|y'' + 0.6y' + 4y = 0, y(0)=2, y'(0)=0
Heat equation|u_t=\alpha u_{xx}|u temperature (K), α diffusivity (m²/s), x length (m), t time (s)|1D homogeneous medium, no source|\alpha=u_t/u_{xx}|y=exp(-t)*sin(x)
Wave equation|u_{tt}=c^2u_{xx}|u displacement (m), c wave speed (m/s), x position (m), t time (s)|Uniform 1D wave speed|c^2=u_{tt}/u_{xx}|y=sin(x-t)
Laplace equation|u_{xx}+u_{yy}=0|u potential, x,y coordinates (m)|Source-free plane|u_{xx}=-u_{yy}|z=x^2-y^2
Laplace transform|\mathcal L\{e^{at}\}=\frac1{s-a}|a rate (s⁻¹), s complex frequency (s⁻¹), t time (s)|Re(s) > Re(a)|\mathcal L^{-1}\{1/(s-a)\}=e^{at}|laplace(exp(a*t),t,s)
#Probability and statistics|Algebra
Arithmetic mean|\mu=\frac1n\sum_i x_i|μ mean, xᵢ values, n count|Nonempty sample|\sum_i x_i=n\mu|mean([2,5,8,11])
Sample variance|s^2=\frac{\sum_i(x_i-\bar x)^2}{n-1}|s standard deviation, x̄ mean, n count|n > 1, unbiased estimate for IID data|\sum_i(x_i-\bar x)^2=(n-1)s^2|variance([2,5,8,11])
Standard score|z=\frac{x-\mu}{\sigma}|x value, μ mean, σ standard deviation, z score|σ > 0|x=\mu+z\sigma|z=(x-mu)/sigma
Bayes’ theorem|P(A\mid B)=\frac{P(B\mid A)P(A)}{P(B)}|A,B events, P probability|P(B) > 0|P(A\cap B)=P(A\mid B)P(B)|posterior=likelihood*prior/evidence
Conditional probability|P(A\mid B)=\frac{P(A\cap B)}{P(B)}|A,B events, P probability|P(B) > 0|P(A\cap B)=P(A\mid B)P(B)|conditional=joint/marginal
Binomial expectation|\mu=np|μ expectation, n trials, p probability|Independent identical Bernoulli trials|p=\mu/n|mu=n*p
Poisson variance|\sigma^2=\lambda|σ standard deviation, λ mean count|Poisson distribution|\sigma=\sqrt{\lambda}|sigma=sqrt(lambda)
Normal density|f(x)=\frac{\exp[-(x-\mu)^2/(2\sigma^2)]}{\sigma\sqrt{2\pi}}|μ mean, σ spread, x value, f density|Normal variable with σ > 0|f(\mu)=1/(\sigma\sqrt{2\pi})|y=exp(-x^2/2)/sqrt(2*pi)
#Kinematics|Mechanics
Average velocity|v=\Delta x/\Delta t|v velocity (m/s), Δx displacement (m), Δt elapsed time (s)|Nonzero time interval|\Delta x=v\Delta t|v=d/t
Average acceleration|a=(v-u)/t|a acceleration (m/s²), u,v initial and final speeds (m/s), t time (s)|Straight line, t > 0|v=u+at|a=(v-u)/t
Uniform acceleration|s=ut+\tfrac12 at^2|s displacement (m), u initial velocity (m/s), a acceleration (m/s²), t time (s)|Constant acceleration|a=2(s-ut)/t^2|s=u*t+a*t^2/2
Velocity and displacement|v^2=u^2+2as|u,v velocities (m/s), a acceleration (m/s²), s displacement (m)|Constant acceleration|s=(v^2-u^2)/(2a)|solve(v^2=u^2+2*a*s,v)
Projectile range|R=\frac{v_0^2\sin(2\theta)}g|R range (m), v₀ speed (m/s), θ angle (rad), g gravity (m/s²)|Level ground, no drag|v_0=\sqrt{Rg/\sin(2\theta)}|R=v0^2*sin(2*theta)/g
Time of flight|T=\frac{2v_0\sin\theta}g|T time (s), v₀ speed (m/s), θ angle (rad), g gravity (m/s²)|Level ground, no drag|g=2v_0\sin\theta/T|T=2*v0*sin(theta)/g
Peak height|H=\frac{v_0^2\sin^2\theta}{2g}|H rise (m), v₀ speed (m/s), θ angle (rad), g gravity (m/s²)|Upward launch, no drag|v_0\sin\theta=\sqrt{2gH}|H=v0^2*sin(theta)^2/(2*g)
Free fall|h=\frac12gt^2|h drop (m), g gravity (m/s²), t time (s)|From rest without drag|t=\sqrt{2h/g}|h=g*t^2/2
#Dynamics|Mechanics
Newton’s second law|F=ma|F net force (N), m mass (kg), a acceleration (m/s²)|Constant mass, inertial frame|a=F/m,\quad m=F/a|F=m*a
Weight|W=mg|W weight (N), m mass (kg), g gravity (m/s²)|Local gravitational field|m=W/g|W=m*g
Hooke’s law|F=-kx|F restoring force (N), k stiffness (N/m), x extension (m)|Linear elastic limit|x=-F/k|F=-k*x
Sliding friction|f=\mu N|f friction (N), μ kinetic coefficient, N normal force (N)|Sliding contact|\mu=f/N|f=mu*N
Centripetal force|F=\frac{mv^2}r|F force (N), m mass (kg), v speed (m/s), r radius (m)|Circular motion|v=\sqrt{Fr/m}|F=m*v^2/r
Simple pendulum|T=2\pi\sqrt{L/g}|T period (s), L length (m), g acceleration (m/s²)|Small oscillations|L=gT^2/(4\pi^2)|T=2*pi*sqrt(L/g)
#Energy and momentum|Mechanics
Kinetic energy|K=\tfrac12 mv^2|K energy (J), m mass (kg), v speed (m/s)|Nonrelativistic translation|v=\sqrt{2K/m}|K=m*v^2/2
Gravitational potential energy|U=mgh|U energy (J), m mass (kg), g gravity (m/s²), h height (m)|Uniform field|h=U/(mg)|U=m*g*h
Elastic energy|U=\tfrac12 kx^2|U energy (J), k stiffness (N/m), x stretch (m)|Ideal spring|k=2U/x^2|U=k*x^2/2
Work by a constant force|W=Fd\cos\theta|W work (J), F force (N), d displacement (m), θ angle (rad)|Constant force|F=W/(d\cos\theta)|W=F*d*cos(theta)
Average power|P=W/t|P power (W), W work (J), t time (s)|t > 0|W=Pt|P=W/t
Linear momentum|p=mv|p momentum (kg m/s), m mass (kg), v velocity (m/s)|Nonrelativistic|v=p/m|p=m*v
Impulse|J=F_{\rm avg}\Delta t|J impulse (N s), F average force (N), Δt time (s)|Same interval for average force|F_{\rm avg}=J/\Delta t|J=F*t
#Rotational motion|Mechanics
Angular speed|\omega=2\pi f|ω angular speed (rad/s), f frequency (Hz)|Periodic motion|f=\omega/(2\pi)|omega=2*pi*f
Tangential speed|v=\omega r|v speed (m/s), ω angular speed (rad/s), r radius (m)|Rigid rotation|r=v/\omega|v=omega*r
Torque|\tau=rF\sin\theta|τ torque (N m), r lever arm (m), F force (N), θ angle (rad)|About a specified pivot|F=\tau/(r\sin\theta)|tau=r*F*sin(theta)
Rotational dynamics|\tau=I\alpha|τ torque (N m), I inertia (kg m²), α acceleration (rad/s²)|Fixed axis and inertia|\alpha=\tau/I|tau=I*alpha
Rotational energy|K=\tfrac12 I\omega^2|K energy (J), I inertia (kg m²), ω speed (rad/s)|Rigid body|I=2K/\omega^2|K=I*omega^2/2
Angular momentum|L=I\omega|L momentum (kg m²/s), I inertia (kg m²), ω speed (rad/s)|Along principal axis|\omega=L/I|L=I*omega
#Gravitation|Mechanics
Universal gravitation|F=GMm/r^2|F force (N), G constant (N m²/kg²), M,m masses (kg), r separation (m)|Point masses or external spherical fields|r=\sqrt{GMm/F}|F=G*M*m/r^2
Gravitational field|g=GM/r^2|g acceleration (m/s²), G constant (N m²/kg²), M mass (kg), r radius (m)|Outside spherical mass|M=gr^2/G|g=G*M/r^2
Escape speed|v=\sqrt{2GM/r}|v speed (m/s), G constant (N m²/kg²), M mass (kg), r radius (m)|Isolated Newtonian source|r=2GM/v^2|v=sqrt(2*G*M/r)
Circular orbit|v=\sqrt{GM/r}|v speed (m/s), G constant (N m²/kg²), M mass (kg), r radius (m)|Negligible satellite mass|M=v^2r/G|v=sqrt(G*M/r)
Kepler’s third law|T^2=4\pi^2a^3/(GM)|T period (s), a semimajor axis (m), G constant (N m²/kg²), M total mass (kg)|Bound two-body orbit|a^3=GMT^2/(4\pi^2)|solve(T^2=4*pi^2*a^3/(G*M),T)
#Fluids|Mechanics
Density|\rho=m/V|ρ density (kg/m³), m mass (kg), V volume (m³)|Volume average|m=\rho V|rho=m/V
Pressure|p=F/A|p pressure (Pa), F normal force (N), A area (m²)|Uniform normal load|F=pA|p=F/A
Hydrostatic pressure|\Delta p=\rho gh|Δp change (Pa), ρ density (kg/m³), g gravity (m/s²), h depth (m)|Static incompressible fluid|h=\Delta p/(\rho g)|p=rho*g*h
Archimedes’ principle|F_b=\rho gV|F buoyancy (N), ρ fluid density (kg/m³), g gravity (m/s²), V displaced volume (m³)|Uniform density fluid|V=F_b/(\rho g)|F=rho*g*V
Volume flow|Q=Av|Q flow (m³/s), A area (m²), v mean normal speed (m/s)|Across one section|v=Q/A|Q=A*v
Continuity|A_1v_1=A_2v_2|A areas (m²), v section velocities (m/s)|Steady incompressible flow|v_2=A_1v_1/A_2|v2=A1*v1/A2
Bernoulli’s equation|B=p+\rho v^2/2+\rho gh|B total pressure (Pa), p pressure (Pa), ρ density (kg/m³), v speed (m/s), g gravity (m/s²), h elevation (m)|Steady inviscid incompressible streamline|p=B-\rho v^2/2-\rho gh|B=p+rho*v^2/2+rho*g*h
#Thermodynamics|Thermodynamics
Ideal gas law|pV=nRT|p pressure (Pa), V volume (m³), n amount (mol), R constant (J/mol/K), T temperature (K)|Ideal equilibrium gas|T=pV/(nR)|p=n*R*T/V
Sensible heat|Q=mc\Delta T|Q heat (J), m mass (kg), c heat capacity (J/kg/K), ΔT change (K)|Constant specific heat, no phase change|c=Q/(m\Delta T)|Q=m*c*dT
Latent heat|Q=mL|Q heat (J), m mass (kg), L latent heat (J/kg)|Phase change at constant temperature|L=Q/m|Q=m*L
First law|\Delta U=Q-W|ΔU internal energy change (J), Q heat input (J), W work done by system (J)|Closed system|Q=\Delta U+W|dU=Q-W
Isobaric work|W=p\Delta V|W work (J), p pressure (Pa), ΔV volume change (m³)|Constant external pressure|\Delta V=W/p|W=p*dV
Carnot efficiency|\eta=1-T_c/T_h|η efficiency, T cold and hot temperatures (K)|Reversible engine, 0 < Tc < Th|T_c=T_h(1-\eta)|eta=1-Tc/Th
Entropy change|\Delta S=Q_{\rm rev}/T|ΔS entropy (J/K), Q reversible heat (J), T temperature (K)|Reversible isothermal transfer|Q_{\rm rev}=T\Delta S|dS=Q/T
#Waves and optics|Optics
Wave speed|v=f\lambda|v speed (m/s), f frequency (Hz), λ wavelength (m)|Phase velocity|\lambda=v/f|v=f*lambda
Wave period|T=1/f|T period (s), f frequency (Hz)|Periodic signal, f > 0|f=1/T|T=1/f
Wavenumber|k=2\pi/\lambda|k wavenumber (rad/m), λ wavelength (m)|Sinusoidal wave|\lambda=2\pi/k|k=2*pi/lambda
Refractive index|n=c/v|n index, c vacuum speed (m/s), v phase speed (m/s)|At a specified frequency|v=c/n|n=c/v
Snell’s law|n_1\sin\theta_1=n_2\sin\theta_2|n indices, θ angles from normal (rad)|Refracting isotropic interface|\sin\theta_2=n_1\sin\theta_1/n_2|theta2=asin(n1*sin(theta1)/n2)
Thin lens equation|\frac1f=\frac1{d_o}+\frac1{d_i}|f focal length (m), dₒ object distance (m), dᵢ image distance (m)|Paraxial rays, thin lens|d_i=fd_o/(d_o-f)|di=f*do1/(do1-f)
Magnification|M=-d_i/d_o|M magnification, dᵢ,dₒ image and object distances (m)|Paraxial thin lens|d_i=-Md_o|M=-di/do1
Double slit maxima|d\sin\theta=m\lambda|d separation (m), θ angle (rad), m integer order, λ wavelength (m)|Coherent light, far field|\lambda=d\sin\theta/m|lambda=d*sin(theta)/m
#Electrostatics|Electromagnetism
Coulomb’s law|F=kq_1q_2/r^2|F radial force (N), k constant (N m²/C²), q charges (C), r separation (m)|Stationary point charges|q_1=Fr^2/(kq_2)|F=k*q1*q2/r^2
Electric field|E=F/q|E field (N/C), F force (N), q charge (C)|Nonzero test charge|F=qE|E=F/q
Electric potential|V=kq/r|V potential (V), k constant (N m²/C²), q charge (C), r radius (m)|Point charge, zero at infinity|q=Vr/k|V=k*q/r
Capacitance|C=Q/V|C capacitance (F), Q charge (C), V voltage (V)|Linear capacitor|Q=CV|C=Q/V
Capacitor energy|U=\tfrac12 CV^2|U energy (J), C capacitance (F), V voltage (V)|Linear capacitor|C=2U/V^2|U=C*V^2/2
#Circuits|Electromagnetism
Ohm’s law|V=IR|V voltage (V), I current (A), R resistance (Ω)|Ohmic conductor|I=V/R,\quad R=V/I|V=I*R
Electric power|P=VI|P power (W), V voltage (V), I current (A)|DC or instantaneous values|I=P/V|P=V*I
Joule heating|Q=I^2Rt|Q heat (J), I current (A), R resistance (Ω), t time (s)|Constant current and resistance|R=Q/(I^2t)|Q=I^2*R*t
Wire resistance|R=\rho L/A|R resistance (Ω), ρ resistivity (Ω m), L length (m), A area (m²)|Uniform conductor|\rho=RA/L|R=rho*L/A
Series resistance|R=R_1+R_2|R equivalent, R₁,R₂ resistances (Ω)|Two resistors in series|R_1=R-R_2|R=R1+R2
Parallel resistance|R=R_1R_2/(R_1+R_2)|R equivalent, R₁,R₂ resistances (Ω)|Two positive parallel resistors|1/R=1/R_1+1/R_2|R=R1*R2/(R1+R2)
RC time constant|\tau=RC|τ time (s), R resistance (Ω), C capacitance (F)|First-order RC circuit|C=\tau/R|tau=R*C
#Magnetism|Electromagnetism
Magnetic force|F=qvB\sin\theta|F signed force component (N), q charge (C), v speed (m/s), B field (T), θ angle (rad)|Uniform magnetic field|B=F/(qv\sin\theta)|F=q*v*B*sin(theta)
Force on a wire|F=ILB\sin\theta|F force (N), I current (A), L length (m), B field (T), θ angle (rad)|Straight wire in uniform field|I=F/(LB\sin\theta)|F=I*L*B*sin(theta)
Magnetic flux|\Phi=BA\cos\theta|Φ flux (Wb), B field (T), A area (m²), θ normal angle (rad)|Flat surface and uniform field|B=\Phi/(A\cos\theta)|phi=B*A*cos(theta)
Faraday’s law|\mathcal E=-N\frac{\Delta\Phi}{\Delta t}|E mean emf (V), N turns, ΔΦ flux change (Wb), Δt time (s)|Identical flux per turn|\Delta\Phi=-\mathcal E\Delta t/N|emf=-N*dphi/dt
Inductor energy|U=\tfrac12 LI^2|U energy (J), L inductance (H), I current (A)|Linear inductor|L=2U/I^2|U=L*I^2/2
#Special relativity|Quantum/Relativity
Lorentz factor|\gamma=\frac{1}{\sqrt{1-v^2/c^2}}|γ factor, v relative speed (m/s), c light speed (m/s)|Inertial frames, v < c|v=c\sqrt{1-\gamma^{-2}}|gamma1=1/sqrt(1-v^2/c^2)
Time dilation|\Delta t=\gamma\Delta\tau|Δt coordinate time (s), Δτ proper time (s), γ Lorentz factor|Uniform relative motion|\Delta\tau=\Delta t/\gamma|dt=gamma1*tau
Length contraction|L=L_0/\gamma|L observed length (m), L₀ proper length (m), γ Lorentz factor|Parallel to motion, simultaneous endpoints|L_0=\gamma L|L=L0/gamma1
Rest energy|E_0=mc^2|E₀ rest energy (J), m invariant mass (kg), c light speed (m/s)|Rest frame|m=E_0/c^2|E0=m*c^2
Energy–momentum relation|E^2=p^2c^2+m^2c^4|E energy (J), p momentum (kg m/s), m mass (kg), c light speed (m/s)|Free relativistic particle|p=\sqrt{E^2-m^2c^4}/c|E=sqrt(p^2*c^2+m^2*c^4)
#Quantum mechanics|Quantum/Relativity
Planck relation|E=hf|E photon energy (J), h Planck constant (J s), f frequency (Hz)|Single photon|f=E/h|E=h*f
Photon wavelength|E=hc/\lambda|E energy (J), h Planck constant (J s), c light speed (m/s), λ wavelength (m)|Vacuum wavelength|\lambda=hc/E|E=h*c/lambda
De Broglie wavelength|\lambda=h/p|λ wavelength (m), h Planck constant (J s), p momentum (kg m/s)|Momentum eigenstate, p ≠ 0|p=h/\lambda|lambda=h/p
Heisenberg uncertainty|\Delta x\Delta p\ge\hbar/2|Δx spread (m), Δp momentum spread (kg m/s), ℏ reduced Planck constant (J s)|Canonical pair on one axis|\Delta p\ge\hbar/(2\Delta x)|dpMin=hbar/(2*dx)
Particle in a box|E_n=\frac{n^2h^2}{8mL^2}|E energy (J), n positive integer, h Planck constant (J s), m mass (kg), L length (m)|Infinite one-dimensional square well|L=nh/\sqrt{8mE_n}|En=n^2*h^2/(8*m*L^2)
Quantum oscillator|E_n=\hbar\omega(n+\tfrac12)|E energy (J), ℏ action (J s), ω frequency (rad/s), n nonnegative integer|One-dimensional harmonic potential|\omega=E_n/[\hbar(n+1/2)]|En=hbar*omega*(n+1/2)
`;
export const catalog: Formula[] = source
  .trim()
  .split("#")
  .filter(Boolean)
  .flatMap((section) => {
    const [header, ...lines] = section.trim().split("\n");
    const [category, domain] = header.trim().split("|");
    return lines.map((line) => {
      const [name, tex, variables, validity, rearranged, expression] = line.trim().split("|");
      return {
        id: "seed-" + name,
        name,
        category,
        domain: domain as Domain,
        tex,
        variables,
        validity,
        rearranged,
        expression,
      };
    });
  });
