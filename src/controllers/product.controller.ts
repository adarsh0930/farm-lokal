import { Request, Response } from 'express';
import { PrismaClient, Prisma } from '@prisma/client';
import redis from '../utils/redis';

const prisma = new PrismaClient();

export const getProducts = async (req: Request, res: Response) => {
    try {
        const limit = parseInt(req.query.limit as string) || 20;
        const cursor = req.query.cursor as string | undefined;
        const search = req.query.search as string | undefined;
        const sortField = (req.query.sortField as string) || 'createdAt';
        const sortOrder = (req.query.sortOrder as string) === 'asc' ? 'asc' : 'desc';
        const category = req.query.category as string | undefined;
        const minPrice = req.query.minPrice ? parseFloat(req.query.minPrice as string) : undefined;
        const maxPrice = req.query.maxPrice ? parseFloat(req.query.maxPrice as string) : undefined;

        // Cache Key Generation
        const cacheKey = `products:${JSON.stringify(req.query)}`;
        const cachedData = await redis.get(cacheKey);

        if (cachedData) {
            return res.json(JSON.parse(cachedData));
        }

        // Build Query
        const where: Prisma.ProductWhereInput = {};

        if (search) {
            where.OR = [
                { name: { contains: search } }, // Note: For high performance, use FullText search capabilities if enabled in DB
                { description: { contains: search } },
            ];
        }

        if (category) {
            where.category = category;
        }

        if (minPrice || maxPrice) {
            where.price = {};
            if (minPrice) where.price.gte = minPrice;
            if (maxPrice) where.price.lte = maxPrice;
        }

        const products = await prisma.product.findMany({
            take: limit,
            skip: cursor ? 1 : 0,
            cursor: cursor ? { id: cursor } : undefined,
            where,
            orderBy: {
                [sortField]: sortOrder,
            },
        });

        const nextCursor = products.length === limit ? products[products.length - 1].id : null;

        const responseData = {
            data: products,
            pagination: {
                nextCursor,
                limit,
            },
        };

        // Cache for 60 seconds
        await redis.set(cacheKey, JSON.stringify(responseData), 'EX', 60);

        res.json(responseData);
    } catch (error) {
        console.error('Error fetching products:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};
