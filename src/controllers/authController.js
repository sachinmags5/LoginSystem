import { User } from '../models/usersModel.js';
import { signupSchema, signinSchema, acceptCodeSchema, changePasswordSchema, acceptFPCodeSchema } from '../middlewares/validators.js';
import { dohash,dohashvalidation, hmacProcess } from '../utils/hashing.js';
import jwt from 'jsonwebtoken';
import { transport } from '../middlewares/sendMail.js';
import dotenv from 'dotenv';
dotenv.config();

export const signup = async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: "email and password are required" });
    }else{
        // Implement actual authentication logic here
        
        try{
            const {error, value} = signupSchema.validate({email,password});
            if(error){
                return res.status(401).json({ sucess: false,message : error.details[0].message }); 
            }            
            const existingUser = await User.findOne({ email });
            if (existingUser) {
                return res.status(400).json({ sucess:false, message: "Email already in use" });
            }
            
            const hashedPassword = await dohash(password);
            const newUser = new User({ email, password: hashedPassword });
            const result = await newUser.save();
            result.password = undefined; // Exclude password from the response
            return res.status(201).json({ sucess:true, message: "User registered successfully", user: result });

        }
        catch(err){
            return res.status(500).json(err.message);
        }
        
    }
};

export const signin = async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: "email and password are required" });
    }
    try {
        const { error, value } = signinSchema.validate({ email, password });
        if (error) {
            return res.status(401).json({ success: false, message: error.details[0].message });
        }
        const existingUser = await User.findOne({ email }).select('+password');
        if (!existingUser) {
            return res.status(401).json({ success: false, message: "User Does not exists" });
        }
        const isPasswordValid = await dohashvalidation(password, existingUser.password);
        if (!isPasswordValid) {
            return res.status(401).json({ success: false, message: "Invalid credentials" });
        }

        const token = jwt.sign({
            userId: existingUser._id,
            email: existingUser.email,
            verified: existingUser.verified
        }, process.env.JWT_TOKEN_SECRET, { expiresIn: '1h' });
        
         res.cookie('Authorization', 'Bearer'+token,{expires:new Date(Date.now()+3600000),httpOnly:process.env.NODE_ENV==='production'?true:false,secure:process.env.NODE_ENV==='production'?true:false,sameSite:process.env.NODE_ENV==='production'?'none':'lax'})
         .json({ success: true, message: "Signin successful", token });


    } catch (error) {
        console.error(error);
    }
}

export const signout = (req, res) => {
    res.clearCookie('Authorization',{httpOnly:process.env.NODE_ENV==='production'?true:false,secure:process.env.NODE_ENV==='production'?true:false,sameSite:process.env.NODE_ENV==='production'?'none':'lax'})
    .json({ success: true, message: "Signout successful" });
}

export const sendVerificationCode = async (req, res) => {
    const { email } = req.body;
    if (!email) {
        return res.status(400).json({ error: "email is required" });
    }
    try {
        const existingUser = await User.findOne({ email });
        if (!existingUser) {
            return res.status(401).json({ success: false, message: "User Does not exists" });
        }
        if (existingUser.verified) {
            return res.status(400).json({ success: false, message: "You are already verified" });
        }
        const codeValue = Math.floor(100000 + Math.random() * 900000).toString(); // Generate a 6-digit code
        
        transport.verify((error, success) => {
        if (error) {
            console.error("Transport verify error:", error);
        } else {
            console.log("Server is ready to send emails");
        }
        });
        // Send the code via email
        let info = await transport.sendMail({
            from: process.env.NODE_CODE_SENDING_EMAIL_ADDRESS,
            to: existingUser.email,
            subject: ' Verification Code',
            // text: `Your verification code is: ${codeValue}`,
            html: `<b>Your verification code is: ${codeValue}</b>`,
        });
        
       
        if(!info) {
            return res.status(500).json({ success: false, message: "Failed to send verification code" });
        }
       
        if (info.accepted && info.accepted[0] === existingUser.email) {
            const hmacSecret = process.env.HMAC_CODE_VERIFICATION_SECRET;
            if (!hmacSecret) {
                console.error('HMAC secret missing. Set HMAC_CODE_VERIFICATION_SECRET in .env');
                return res.status(500).json({ success: false, message: 'Server configuration error' });
            }
            const hashedCodeValue = hmacProcess(codeValue.toString(), hmacSecret);
            existingUser.verificationCode = hashedCodeValue;
            existingUser.verificationCodeValidation = Date.now();
            await existingUser.save();
            return res.status(200).json({ success: true, message: 'Verification code sent to your email' });
        } else {
            return res.status(500).json({ success: false, message: 'Failed to send verification code' });
        }
      
    }
    catch (error) {
        console.error(error);
    }
    
}

export const verifyVerificationCode = async (req, res) => {
    const { email, code } = req.body;   
    if (!email || !code) {
        return res.status(400).json({ error: "email and code are required" });
    }   
    try {

        const {error, value} = acceptCodeSchema.validate({email,code});
        if(error){
            return res.status(401).json({ sucess: false,message : error.details[0].message }); 
        }
        const codeValue = code.toString();

        const existingUser = await User.findOne({ email }).select('+verificationCode +verificationCodeValidation');
        if (!existingUser) {
            return res.status(401).json({ success: false, message: "User Does not exists" });
        }       
        if (existingUser.verified) {
            return res.status(400).json({ success: false, message: "You are already verified" });
        }   
        if (!existingUser.verificationCode || !existingUser.verificationCodeValidation) {
            return res.status(400).json({ success: false, message: "No verification code found. Please request a new one." });
        }
        const currentTime = Date.now();
        const codeGenerationTime = existingUser.verificationCodeValidation;
        const timeDifference = currentTime - codeGenerationTime;
        const minutesDifference = Math.floor(timeDifference / 60000);
        if (minutesDifference > 10) {
            return res.status(400).json({ success: false, message: "Verification code has expired. Please request a new one." });
        }
        const hmacSecret = process.env.HMAC_CODE_VERIFICATION_SECRET;
        if (!hmacSecret) {
            console.error('HMAC secret missing. Set HMAC_CODE_VERIFICATION_SECRET in .env');
            return res.status(500).json({ success: false, message: 'Server configuration error' });
        }
        const isCodeValid = hmacProcess(codeValue, hmacSecret) === existingUser.verificationCode;
        if (!isCodeValid) {
            return res.status(400).json({ success: false, message: "Invalid verification code" });
        }
        existingUser.verified = true;
        existingUser.verificationCode = undefined;
        existingUser.verificationCodeValidation = undefined;
        await existingUser.save();
        return res.status(200).json({ success: true, message: "Email verified successfully" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
}

export const changePassword = async (req, res) => {
    const {userId , verified} = req.user;
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) {
        return res.status(400).json({ error: "oldPassword and newPassword are required" });
    }
    try {
        const {error, value} = changePasswordSchema.validate({oldPassword,newPassword});
        if(error){
            return res.status(401).json({ sucess: false,message : error.details[0].message }); 
        }
        if(!verified){
            return res.status(403).json({ success: false, message: "User email not verified" });
        }
        const existingUser = await User.findById(userId).select('+password');   
        if (!existingUser) {
            return res.status(401).json({ success: false, message: "User Does not exists" });
        }
        const result = await dohashvalidation(oldPassword, existingUser.password);
        if (!result) {
            return res.status(401).json({ success: false, message: "Old password is incorrect" });
        }
        const hashedNewPassword = await dohash(newPassword);
        existingUser.password = hashedNewPassword;
        await existingUser.save();
        return res.status(200).json({ success: true, message: "Password changed successfully" }); 

    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
    
}   

export const sendForgotPasswordCode = async (req, res) => {
    const { email } = req.body;
    if (!email) {
        return res.status(400).json({ error: "email is required" });
    }
    try {
        const existingUser = await User.findOne({ email });
        if (!existingUser) {
            return res.status(401).json({ success: false, message: "User Does not exists" });
        }
        
        const codeValue = Math.floor(100000 + Math.random() * 900000).toString(); // Generate a 6-digit code
        
        transport.verify((error, success) => {
        if (error) {
            console.error("Transport verify error:", error);
        } else {
            console.log("Server is ready to send emails");
        }
        });
        // Send the code via email
        let info = await transport.sendMail({
            from: process.env.NODE_CODE_SENDING_EMAIL_ADDRESS,
            to: existingUser.email,
            subject: 'Forgot Password Code',
            // text: `Your verification code is: ${codeValue}`,
            html: `<b>Your Password code is: ${codeValue}</b>`,
        });
       
        if(!info) {
            return res.status(500).json({ success: false, message: "Failed to send verification code" });
        }
       
        if (info.accepted && info.accepted[0] === existingUser.email) {
            const hmacSecret = process.env.HMAC_CODE_VERIFICATION_SECRET;
            if (!hmacSecret) {
                console.error('HMAC secret missing. Set HMAC_CODE_VERIFICATION_SECRET in .env');
                return res.status(500).json({ success: false, message: 'Server configuration error' });
            }
            const hashedCodeValue = hmacProcess(codeValue.toString(), hmacSecret);
            existingUser.forgotpasswordCode = hashedCodeValue;
            existingUser.forgotpasswordCodeValidation = Date.now();
            await existingUser.save();
            return res.status(200).json({ success: true, message: 'Code sent to your email' });
        } else {
            return res.status(500).json({ success: false, message: 'Failed to send  code' });
        }
      
    }
    catch (error) {
        console.error(error);
    }
    
}

export const verifyForgotPasswordCode = async (req, res) => {
    const { email, code , newPassword } = req.body;   
    if (!email || !code) {
        return res.status(400).json({ error: "email and code are required" });
    }   
    try {

        const {error, value} = acceptFPCodeSchema.validate({email,code,newPassword});
        if(error){
            return res.status(401).json({ sucess: false,message : error.details[0].message }); 
        }
        const codeValue = code.toString();

        const existingUser = await User.findOne({ email }).select('+forgotpasswordCode +forgotpasswordCodeValidation');
        if (!existingUser) {
            return res.status(401).json({ success: false, message: "User Does not exists" });
        }       
           
        if (!existingUser.forgotpasswordCode || !existingUser.forgotpasswordCodeValidation) {
            return res.status(400).json({ success: false, message: "No Password code found. Please request a new one." });
        }
        const currentTime = Date.now();
        const codeGenerationTime = existingUser.forgotpasswordCodeValidation;
        const timeDifference = currentTime - codeGenerationTime;
        const minutesDifference = Math.floor(timeDifference / 60000);
        if (minutesDifference > 10) {
            return res.status(400).json({ success: false, message: "forgotpasswordCode code has expired. Please request a new one." });
        }
        const hmacSecret = process.env.HMAC_CODE_VERIFICATION_SECRET;
        if (!hmacSecret) {
            console.error('HMAC secret missing. Set HMAC_CODE_VERIFICATION_SECRET in .env');
            return res.status(500).json({ success: false, message: 'Server configuration error' });
        }
        const isCodeValid = hmacProcess(codeValue, hmacSecret) === existingUser.forgotpasswordCode;
        if (!isCodeValid) {
            return res.status(400).json({ success: false, message: "Invalid forgotpasswordCode code" });
        }

        const hashedNewPassword = await dohash(newPassword);
        existingUser.password = hashedNewPassword;
        existingUser.forgotpasswordCode = undefined;
        existingUser.forgotpasswordCodeValidation = undefined;
        await existingUser.save();
        return res.status(200).json({ success: true, message: "Password Updated successfully" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
}