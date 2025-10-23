import jwt from 'jsonwebtoken';

export const indentification = (req, res, next) => {
    let token;
    if(req.headers.client === 'not-browser'){
        token = req.headers.authorization;
    }else{
        token = req.cookies['Authorization'];
    }
    if(!token){
        return res.status(401).json({ success: false, message: 'Unauthorised' });
    }

    try {
        const userToken = token.split(' ')[1];
        const jwtVerified = jwt.verify(userToken, process.env.JWT_TOKEN_SECRET);
        if(jwtVerified){
            req.user = jwtVerified;
            next();
        }else{
            return res.status(401).json({ success: false, message: 'Invalid or expired token' });
        }
    } catch (error) {
        console.error(error);
        return res.status(401).json({ success: false, message: 'Invalid or expired token' });
    }  
};

// export const indentification = (req, res, next) => {
//     const authHeader = req.headers.authorization;
//     if (!authHeader || !authHeader.startsWith('Bearer ')) {
//         return res.status(401).json({ success: false, message: 'Authorization header missing or malformed' });
//     }
//     const token = authHeader.split(' ')[1];
//     try {
//         const decoded = jwt.verify(token, process.env.JWT_TOKEN_SECRET);    
//         req.user = decoded;
//         next();
//     } catch (error) {
//         return res.status(401).json({ success: false, message: 'Invalid or expired token' });
//     }   
// };

export const verifyUserVerified = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });   
    }           
    if (!req.user.verified) {
        return res.status(403).json({ success: false, message: 'User email not verified' });
    }   
    next();
}       

export const verifyUserNotVerified = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ success: false, message: 'User not authenticated' });
    }       
    if (req.user.verified) {
        return res.status(403).json({ success: false, message: 'User email already verified' });
    }   
    next();
};  


