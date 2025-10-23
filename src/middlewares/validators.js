import joi from 'joi';
// import { use } from 'react';

export const signupSchema = joi.object({
    email: joi.string().email({ tlds: { allow: ['com','net'] } }).min(6).max(30).required(),
    password: joi.string().pattern(new RegExp('^[a-zA-Z0-9]{3,30}$')).required()
});


export const signinSchema = joi.object({
    email: joi.string().email({ tlds: { allow: ['com','net'] } }).min(6).max(30).required(),
    password: joi.string().pattern(new RegExp('^[a-zA-Z0-9]{3,30}$')).required()
});

export const acceptCodeSchema = joi.object({ 
    email: joi.string().email({ tlds: { allow: ['com','net'] } }).min(6).max(60).required(),
    code: joi.string().length(6).pattern(new RegExp('^[0-9]{6}$')).required()
});

export const changePasswordSchema = joi.object({
    oldPassword: joi.string().pattern(new RegExp('^[a-zA-Z0-9]{3,30}$')).required(),
    newPassword: joi.string().pattern(new RegExp('^[a-zA-Z0-9]{3,30}$')).required()
});

export const acceptFPCodeSchema = joi.object({
    email: joi.string().email({ tlds: { allow: ['com','net'] } }).min(6).max(60).required(),
    code: joi.string().length(6).pattern(new RegExp('^[0-9]{6}$')).required(),
    newPassword: joi.string().pattern(new RegExp('^[a-zA-Z0-9]{3,30}$')).required()
});

export const postCreationSchema = joi.object({
    title: joi.string().min(3).max(100).required(),
    description: joi.string().min(10).max(1000).required(),
    userId: joi.string().required(),
});