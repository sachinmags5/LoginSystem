import express from "express";
import {indentification}  from "../middlewares/indentification.js";
import {signup , signin , signout , sendVerificationCode, verifyVerificationCode, changePassword,sendForgotPasswordCode , verifyForgotPasswordCode} from "../controllers/authController.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/signin", signin);
router.post("/signout", indentification,  signout);
router.patch("/send-verification-code",indentification, sendVerificationCode);
router.patch("/verify-verification-code",indentification, verifyVerificationCode);
router.patch("/change-password",indentification, changePassword);
router.patch("/send-forgot-password-code", sendForgotPasswordCode);
router.patch("/verify-forgot-password-code", verifyForgotPasswordCode);


export default router;