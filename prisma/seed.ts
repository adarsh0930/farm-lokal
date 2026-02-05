import { PrismaClient } from '@prisma/client';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

async function main() {
    console.log('Seeding database... This might take a while.');

    const BATCH_SIZE = 5000;
    const TOTAL_RECORDS = 100000; // Reduced for demo speed, increase to 1M for full simulation

    for (let i = 0; i < TOTAL_RECORDS; i += BATCH_SIZE) {
        const products = [];
        for (let j = 0; j < BATCH_SIZE; j++) {
            products.push({
                name: faker.commerce.productName(),
                description: faker.commerce.productDescription(),
                price: parseFloat(faker.commerce.price({ min: 10, max: 1000 })),
                category: faker.commerce.department(),
                createdAt: faker.date.past(),
            });
        }

        await prisma.product.createMany({
            data: products,
        });
        console.log(`Inserted ${i + BATCH_SIZE} records`);
    }
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
