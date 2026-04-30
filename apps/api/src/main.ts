import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common/services/logger.service';
import { NestExpressApplication } from '@nestjs/platform-express';
import { seedDatabase } from './seed';
import { ValidationPipe } from '@nestjs/common';
import { VersionHeaderInterceptor } from './common/interceptors/version-header.interceptor';

async function bootstrap() {
    const logger = new Logger("Bootstrap");

    try {
        const app = await NestFactory.create<NestExpressApplication>(AppModule);

        // Add version header to every response for frontend version check
        app.useGlobalInterceptors(new VersionHeaderInterceptor());

        // Enable CORS for frontend access
        const corsOptions = {
            origin: '*',
            methods: 'GET, POST, PUT, DELETE, PATCH',
            allowedHeaders: 'Content-Type, Authorization',
            exposedHeaders: ['X-App-Version'],
        };
        app.enableCors(corsOptions);

        // Enable global validation pipe with transformation
        app.useGlobalPipes(new ValidationPipe({ transform: true }));

        // Get port from environment or default to 3001
        const port = parseInt(process.env.APP_PORT, 10) || 3001;
        await seedDatabase();
        await app.listen(port);
        logger.log(`🚀 HMS API is running on http://localhost:${port}`);
        logger.log(`📊 Database: PostgreSQL on ${process.env.DB_HOST}:${process.env.DB_PORT}`);
        logger.log(`🏨 Ready for hotel management operations!`);
    } catch (error) {
        logger.error('❌ Failed to start HMS API:', error);
        process.exit(1);
    }
}
bootstrap();
