export const AUTH_SCREEN_PATHS=Object.freeze({
 login:"/login",
 "login-password":"/login/password",
 "login-qr":"/login/qr",
 "reset-email":"/forgot-password",
 "reset-code":"/forgot-password/verify",
 "reset-success":"/forgot-password/complete",
 "register-type":"/register",
 "register-private":"/register/private",
 "register-company":"/register/professional",
 "register-company-info":"/register/professional/company",
 "register-profile":"/register/professional/profile",
 "register-success":"/register/complete"
});

const PATH_TO_SCREEN=new Map(Object.entries(AUTH_SCREEN_PATHS).map(([screen,path])=>[path,screen]));

const TITLES=Object.freeze({
 login:"Sign in",
 "login-password":"Sign in",
 "login-qr":"Scan to sign in",
 "reset-email":"Reset password",
 "reset-code":"Reset password",
 "reset-success":"Password reset complete",
 "register-type":"Create account",
 "register-private":"Private account",
 "register-company":"Organisation registration",
 "register-company-info":"Company information",
 "register-profile":"Account information",
 "register-success":"Registration complete"
});

export function normalizedAuthPath(pathname){
 const path=String(pathname||"/");
 return path.length>1?path.replace(/\/+$/,""):path;
}

export function authScreenFromPath(pathname){
 return PATH_TO_SCREEN.get(normalizedAuthPath(pathname))||null;
}

export function authPathForScreen(screen){
 return AUTH_SCREEN_PATHS[screen]||AUTH_SCREEN_PATHS.login;
}

export function authScreenTitle(screen){
 return TITLES[screen]||"Account";
}
