import { DataSource } from "typeorm";
import { Role } from "./roles/role.entity";
import { rolesSeedData } from "./seedData/role";
import { userSeedData } from "./seedData/user";
import { User } from "./users/user.entity";
import * as bcrypt from 'bcrypt';
import { Hotel } from "./hotels/hotel.entity";
import { hotelSeedData } from "./seedData/hotel";
import { Province } from "./address/entities/province.entity";
import { District } from "./address/entities/district.entity";
import { SubDistrict } from "./address/entities/sub-district.entity";
import { province } from "./seedData/address/province";
import { district } from "./seedData/address/district";
import { subDistrict } from "./seedData/address/subDistrict";

const dataSource = new DataSource({
    type: "postgres",
    host: process.env.DB_HOST,
    port: +process.env.DB_PORT,
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    entities: [Role, User, Hotel, Province, District, SubDistrict],
    synchronize: true,
});

export async function seedDatabase() {
    await dataSource.initialize();
    await dataSource.runMigrations();

    await seedHotels();
    await seedRoles();
    await seedUser();
    await seedAddress();

}

async function seedHotels() {
    const hotelRepository = dataSource.getRepository(Hotel);

    const hotelsData = await hotelRepository.find();
    if (hotelsData.length === 0) {
        await hotelRepository.save(hotelSeedData);
    }
}

async function seedRoles() {
    const roleRepository = dataSource.getRepository(Role);

    const rolesData = await roleRepository.find();
    if (rolesData.length === 0) {
        await roleRepository.save(rolesSeedData);
    }
}


async function seedUser() {
    const userRepository = dataSource.getRepository(User);
    const roleRepository = dataSource.getRepository(Role);

    const usersData = await userRepository.find();
    if (usersData.length === 0) {
        const adminRole = await roleRepository.findOne({ where: { code: 'admin' } });
        if (!adminRole) {
            throw new Error('Admin role not found. Please seed roles first.');
        }
        const usersToSeed = await Promise.all(userSeedData.map(async user => {
            const { confirmPassword, ...userData } = user; // Remove confirmPassword before saving
            return {
                ...userData,
                roleId: adminRole.id,
                password: await bcrypt.hash(user.password, 10),
            };
        }));
        await userRepository.save(usersToSeed);
    }
}

async function seedAddress() {
    const provinceRepo = dataSource.getRepository(Province);
    const districtRepo = dataSource.getRepository(District);
    const subDistrictRepo = dataSource.getRepository(SubDistrict);

    if (await provinceRepo.count() === 0) {
        await provinceRepo.save(province);
    }

    if (await districtRepo.count() === 0) {
        const chunkSize = 1000;
        for (let i = 0; i < district.length; i += chunkSize) {
            await districtRepo.save(district.slice(i, i + chunkSize));
        }
    }

    if (await subDistrictRepo.count() === 0) {
        const chunkSize = 1000;
        for (let i = 0; i < subDistrict.length; i += chunkSize) {
            await subDistrictRepo.save(subDistrict.slice(i, i + chunkSize));
        }
    }
}