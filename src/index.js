import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import authRouter from "./routers/authRouter.js";
import postRouter from "./routers/postRouter.js";

// Load environment variables from .env file
dotenv.config();
const PORT = process.env.PORT || 3000;

const app = express();
app.use(cors());
app.use(helmet());
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

//Db connection
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
    useUnifiedTopology: true,
}).then(() => {
  console.log("Connected to MongoDB");
}).catch((err) => {
  console.error("Failed to connect to MongoDB", err);
});

//Routers
app.use("/api/auth", authRouter);
app.use("/api/posts", postRouter);

//Mock data

let mockUsers = [
    { id: 1, name: "John Doe" },
    { id: 2, name: "Jane Smith" },
    { id: 3, name: "Alice Johnson" },
  ];

let mockProducts = [
    { id: 1, name: "Laptop", price: 999.99 },
    { id: 2, name: "Smartphone", price: 699.99 },
    { id: 3, name: "Tablet", price: 399.99 },
  ];
//get API endpoints  
app.get("/", (req, res) => {
  res.status(201).send({"msg":"Hello, World!"});
});

app.get("/api/users", (req, res) => {
  res.status(200).send(mockUsers);
});
 
app.get("/api/products", (req, res) => {
  res.status(200).send(mockProducts);
});

app.get("/api/users/:id", (req, res) => {
    const userId = parseInt(req.params.id);
    if(isNaN(userId)) {
        return res.status(400).send({ error: "Invalid user ID" });
    }
    const user = mockUsers.find(u => u.id === userId);
    if (user) {
        res.status(200).send(user);
    } else {
        res.status(404).send({ error: "User not found" });
    }   
});

app.get("/api/products/:id", (req, res) => {
    const productId = parseInt(req.params.id);
    if(isNaN(productId)) {
        return res.status(400).send({ error: "Invalid product ID" });
    }
    const product = mockProducts.find(p => p.id === productId);
    if (product) {
        res.status(200).send(product);
    } else {
        res.status(404).send({ error: "Product not found" });
    }   
});

//post API endpoints
app.post("/api/users", (req, res) => {
    const newUser = req.body;
    if (!newUser.name) {
        return res.status(400).send({ error: "Name is required" });
    } 
    newUser.id = mockUsers.length ? mockUsers[mockUsers.length - 1].id + 1 : 1;
    mockUsers.push(newUser);
    res.status(201).send(newUser);
});

app.post("/api/products", (req, res) => {
    const newProduct = req.body;
    if (!newProduct.name || newProduct.price == null) {
        return res.status(400).send({ error: "Name and price are required" });
    } 
    newProduct.id = mockProducts.length ? mockProducts[mockProducts.length - 1].id + 1 : 1;
    mockProducts.push(newProduct);
    res.status(201).send(newProduct);
});



//server listening
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
