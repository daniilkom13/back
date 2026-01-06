// import { DataSource } from 'typeorm';
// import * as bcrypt from 'bcrypt';
// import { User } from '../entities/user.entity';
// import { Category } from '../entities/category.entity';
// import { Listing } from '../entities/listing.entity';
// import { Order } from '../entities/order.entity';
// import { Review } from '../entities/review.entity';
// import { Role } from '../common/enums/role.enum';
// import { ListingStatus } from '../common/enums/listing-status.enum';
// import { OrderStatus } from '../entities/order.entity';

// async function quickSeed() {
//   console.log('🚀 Быстрое заполнение базы данных...');

//   const dataSource = new DataSource({
//     type: 'postgres',
//     host: process.env.DB_HOST || 'localhost',
//     port: parseInt(process.env.DB_PORT || '5432'),
//     username: process.env.DB_USERNAME || 'postgres',
//     password: process.env.DB_PASSWORD || 'yourpassword',
//     database: process.env.DB_DATABASE || 'accshop',
//     entities: [User, Category, Listing, Order, Review],
//     synchronize: false, // Важно: false чтобы не удалить существующие данные
//   });

//   try {
//     await dataSource.initialize();
//     console.log('✅ Подключение к базе данных успешно');

//     // 1. Создаем пользователей
//     console.log('👥 Создаем пользователей...');
//     const users = await createUsers(dataSource);

//     // 2. Создаем категории
//     console.log('📁 Создаем категории...');
//     const categories = await createCategories(dataSource);

//     // 3. Создаем объявления
//     console.log('📋 Создаем объявления...');
//     const listings = await createListings(dataSource, categories, users);

//     // 4. Создаем заказы
//     console.log('🛒 Создаем заказы...');
//     const orders = await createOrders(dataSource, listings, users);

//     // 5. Создаем отзывы
//     console.log('⭐ Создаем отзывы...');
//     await createReviews(dataSource, orders, users);

//     console.log('🎉 База данных успешно заполнена тестовыми данными!');
//     console.log(`
//     📊 Статистика:
//     • Пользователей: ${users.length}
//     • Категорий: ${categories.length}
//     • Объявлений: ${listings.length}
//     • Заказов: ${orders.length}
    
//     🔑 Тестовые аккаунты:
//     • Админ: admin@acchub.com / admin123
//     • Продавец: seller1@acchub.com / seller123
//     • Покупатель: buyer1@acchub.com / buyer123
//     `);
//   } catch (error) {
//     console.error('❌ Ошибка:', error);
//   } finally {
//     await dataSource.destroy();
//     console.log('👋 Соединение закрыто');
//   }
// }

// async function createUsers(dataSource: DataSource) {
//   const userRepository = dataSource.getRepository(User);

//   const usersData = [
//     // Админ
//     {
//       email: 'admin@acchub.com',
//       username: 'admin',
//       password: await bcrypt.hash('admin123', 10),
//       role: Role.ADMIN,
//       profile: { avatar: 'https://i.pravatar.cc/150?img=1' },
//     },
//     // Продавцы
//     {
//       email: 'seller1@acchub.com',
//       username: 'GamerPro',
//       password: await bcrypt.hash('seller123', 10),
//       role: Role.USER,
//       profile: { avatar: 'https://i.pravatar.cc/150?img=3' },
//     },
//     {
//       email: 'seller2@acchub.com',
//       username: 'SteamMaster',
//       password: await bcrypt.hash('seller123', 10),
//       role: Role.USER,
//       profile: { avatar: 'https://i.pravatar.cc/150?img=4' },
//     },
//     // Покупатели
//     {
//       email: 'buyer1@acchub.com',
//       username: 'AlexPlay',
//       password: await bcrypt.hash('buyer123', 10),
//       role: Role.USER,
//       profile: { avatar: 'https://i.pravatar.cc/150?img=6' },
//     },
//     {
//       email: 'buyer2@acchub.com',
//       username: 'StreamGirl',
//       password: await bcrypt.hash('buyer123', 10),
//       role: Role.USER,
//       profile: { avatar: 'https://i.pravatar.cc/150?img=7' },
//     },
//   ];

//   const users = [];
//   for (const userData of usersData) {
//     const existing = await userRepository.findOne({
//       where: { email: userData.email },
//     });
//     if (!existing) {
//       const user = userRepository.create(userData);
//       await userRepository.save(user);
//       users.push(user);
//       console.log(`✅ Создан: ${user.username}`);
//     } else {
//       users.push(existing);
//       console.log(`⚠️  Существует: ${userData.username}`);
//     }
//   }

//   return users;
// }

// async function createCategories(dataSource: DataSource) {
//   const categoryRepository = dataSource.getRepository(Category);

//   const categoriesData = [
//     { name: 'Steam аккаунты', slug: 'steam', icon: 'steam' },
//     { name: 'CS2 / CS:GO', slug: 'cs2', icon: 'gamepad' },
//     { name: 'Valorant', slug: 'valorant', icon: 'crosshairs' },
//     { name: 'Instagram', slug: 'instagram', icon: 'instagram' },
//     { name: 'Spotify', slug: 'spotify', icon: 'spotify' },
//     { name: 'YouTube', slug: 'youtube', icon: 'youtube' },
//     { name: 'Netflix', slug: 'netflix', icon: 'film' },
//   ];

//   const categories = [];
//   for (const catData of categoriesData) {
//     const existing = await categoryRepository.findOne({
//       where: { slug: catData.slug },
//     });
//     if (!existing) {
//       const category = categoryRepository.create(catData);
//       await categoryRepository.save(category);
//       categories.push(category);
//       console.log(`✅ Создана категория: ${catData.name}`);
//     } else {
//       categories.push(existing);
//       console.log(`⚠️  Категория существует: ${catData.name}`);
//     }
//   }

//   return categories;
// }

// async function createListings(
//   dataSource: DataSource,
//   categories: Category[],
//   users: User[],
// ) {
//   const listingRepository = dataSource.getRepository(Listing);
//   const sellers = users.filter(
//     (u) =>
//       u.username.includes('seller') ||
//       u.username.includes('Gamer') ||
//       u.username.includes('Master'),
//   );

//   const listingsData = [
//     {
//       title: 'CS2 | Global Elite Account',
//       description: 'Лучший аккаунт CS2 с высоким рангом',
//       price: 349,
//       stock: 1,
//       categorySlug: 'cs2',
//     },
//     {
//       title: 'Steam аккаунт с играми',
//       description: '150+ игр в библиотеке',
//       price: 499,
//       stock: 1,
//       categorySlug: 'steam',
//     },
//     {
//       title: 'Instagram 50K followers',
//       description: 'Активный аккаунт с подписчиками',
//       price: 450,
//       stock: 1,
//       categorySlug: 'instagram',
//     },
//     {
//       title: 'Spotify Premium Family',
//       description: '6 слотов, гарантия 3 месяца',
//       price: 89,
//       stock: 5,
//       categorySlug: 'spotify',
//     },
//     {
//       title: 'Valorant Radiant аккаунт',
//       description: 'Высокий ранг, все скины',
//       price: 299,
//       stock: 2,
//       categorySlug: 'valorant',
//     },
//     {
//       title: 'YouTube Premium Family',
//       description: 'Без рекламы, 6 слотов',
//       price: 120,
//       stock: 4,
//       categorySlug: 'youtube',
//     },
//     {
//       title: 'Netflix Premium UHD',
//       description: '4K качество, 4 профиля',
//       price: 180,
//       stock: 3,
//       categorySlug: 'netflix',
//     },
//   ];

//   const listings = [];
//   for (let i = 0; i < listingsData.length; i++) {
//     const data = listingsData[i];
//     const seller = sellers[i % sellers.length];
//     const category =
//       categories.find((c) => c.slug === data.categorySlug) || categories[0];

//     const listing = listingRepository.create({
//       title: data.title,
//       description: data.description,
//       price: data.price,
//       stock: data.stock,
//       categoryId: category.id,
//       sellerId: seller.id,
//       status: ListingStatus.ACTIVE,
//       images: [`listing_${i + 1}.jpg`],
//     });

//     await listingRepository.save(listing);
//     listings.push(listing);
//     console.log(`✅ Создано объявление: ${data.title}`);
//   }

//   return listings;
// }

// async function createOrders(
//   dataSource: DataSource,
//   listings: Listing[],
//   users: User[],
// ) {
//   const orderRepository = dataSource.getRepository(Order);
//   const buyers = users.filter(
//     (u) =>
//       u.username.includes('buyer') ||
//       u.username.includes('Alex') ||
//       u.username.includes('Stream'),
//   );

//   const orders = [];
//   for (let i = 0; i < Math.min(3, listings.length); i++) {
//     const listing = listings[i];
//     const buyer = buyers[i % buyers.length];

//     if (listing.sellerId === buyer.id) continue;

//     const order = orderRepository.create({
//       buyerId: buyer.id,
//       sellerId: listing.sellerId,
//       listingId: listing.id,
//       amount: listing.price,
//       quantity: 1,
//       status: OrderStatus.COMPLETED,
//       completedAt: new Date(),
//       accountData: `Логин: buyer_${i}\nПароль: Test123!`,
//     });

//     await orderRepository.save(order);
//     orders.push(order);
//     console.log(`✅ Создан заказ: ${listing.title.slice(0, 20)}...`);
//   }

//   return orders;
// }

// async function createReviews(
//   dataSource: DataSource,
//   orders: Order[],
//   users: User[],
// ) {
//   const reviewRepository = dataSource.getRepository(Review);

//   for (const order of orders) {
//     const buyer = users.find((u) => u.id === order.buyerId);
//     const seller = users.find((u) => u.id === order.sellerId);

//     if (!buyer || !seller) continue;

//     const review = reviewRepository.create({
//       reviewerId: buyer.id,
//       revieweeId: seller.id,
//       orderId: order.id,
//       listingId: order.listingId,
//       rating: 5,
//       comment: 'Отличный продавец! Рекомендую.',
//       isVerified: true,
//     });

//     await reviewRepository.save(review);
//     console.log(`✅ Создан отзыв от ${buyer.username}`);
//   }
// }

// // Запуск
// quickSeed();
