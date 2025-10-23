import {Post} from "../models/postsModel.js";
import { postCreationSchema } from "../middlewares/validators.js";

export const getAllPosts = async (req, res) => {
    // Logic to get all posts
    const {page, limit} = req.query;
    try {
        let pageNum = 0;
        const postsPerPage = 10;
        if(page <=1){
            pageNum = 0;
        }else{
            pageNum = page -1;
        }
        const results = await Post.find()
                                    .sort({createdAt : -1})
                                    .skip(pageNum * postsPerPage)
                                    .limit(postsPerPage)
                                    .populate({path : 'userId', select : 'email'});
        res.status(200).json({
            success: true,
            message: "Posts fetched successfully",
            count: results.length,
            data: results
        });
    } catch (error) {
        console.error(error);
        res.status(500).send("Server Error");
    }
}

export const getSinglePost = async (req, res) => {
    const {_id} = req.query;
    try {
       
        const results = await Post.findOne({_id})
                        .populate({path : 'userId', select : 'email'});
        res.status(200).json({
            success: true,
            message: "Post fetched successfully",
            data: results
        });
    } catch (error) {
        console.error(error);
        res.status(500).send("Server Error");
    }
}

export const createPost = async (req, res) => {
    const {title, description} = req.body;
    const userId = req.user.userId;
    // console.log(userId);
    if(!title || !description){
        return res.status(400).json({
            success: false,
            message: "Title and Description are required"
        });
    }

    try {
        const {error,value} = postCreationSchema.validate({title, description, userId});
        if(error){
            return res.status(401).json({
                success: false,
                message: error.details[0].message
            });
        }   

        const result = await Post.create({
            title,
            description,
            userId
        });
      
        res.status(201).json({
            success: true,
            message: "Post created successfully",
            data: result
        });
    } catch (error) {
        console.error(error);   
        res.status(500).send("Server Error");
    }
    
}

export const updatePost = async (req, res) => {
    const {_id} = req.query;
    const {title, description} = req.body;
    const userId = req.user.userId;
    // console.log('user', req.user);
    const {error, value} = postCreationSchema.validate({title, description, userId});
    if(error){
        return res.status(401).json({
            success: false,
            message: error.details[0].message
        });
    }   

    const post = await Post.findOne({_id, userId});
    if(!post){
        return res.status(404).json({
            success: false,
            message: "Post not found"
        });
    }
    post.title = title || post.title;
    post.description = description || post.description;
    await post.save();
    res.status(200).json({
        success: true,
        message: "Post updated successfully",
        data: post
    });
    

}
export const deletePost = async (req, res) => {
    const {_id} = req.query;
    const userId = req.user.userId;

    const deletedPost = await Post.findOneAndDelete({_id, userId});
    if(!deletedPost){
        return res.status(404).json({
            success: false,
            message: "Post not found"
        });
    }   

    res.status(200).json({
        success: true,
        message: "Post deleted successfully"
    });

}
