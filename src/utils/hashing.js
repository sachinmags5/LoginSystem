import {hash,compare} from 'bcryptjs';
import crypto from 'crypto';

export const dohash = (value,saltValue=10)=>{
    return hash(value,saltValue);
}

export const dohashvalidation = async (value,hashedValue)=>{
    return await compare(value,hashedValue);
}

export const hmacProcess = (value,key)=>{
    
    return crypto.createHmac('sha256', key).update(value).digest('hex');
}