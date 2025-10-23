import express from "express";
import {indentification}  from "../middlewares/indentification.js";
import { createPost, deletePost, getAllPosts, getSinglePost, updatePost } from "../controllers/postsController.js";


const router = express.Router();

router.get("/all-posts", getAllPosts);
router.get("/single-post", getSinglePost);

router.post("/create-post", indentification,  createPost);

router.put("/update-poost",indentification, updatePost);
router.delete("/delete-post",indentification, deletePost);


export default router;