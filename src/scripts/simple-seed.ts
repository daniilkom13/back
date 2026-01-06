// import { NestFactory } from '@nestjs/core';
// import { AppModule } from '../app.module';
// import { DataSource } from 'typeorm';
// import { User } from '../entities/user.entity';
// import { Category } from '../entities/category.entity';
// import { Listing } from '../entities/listing.entity';
// import { Order } from '../entities/order.entity';
// import { Review } from '../entities/review.entity';
// import { Role } from '../common/enums/role.enum';
// import { ListingStatus } from '../common/enums/listing-status.enum';
// import { OrderStatus } from '../entities/order.entity';

// async function bootstrap() {
//   console.log('🚀 Начинаем заполнение базы тестовыми данными...');

//   const app = await NestFactory.create(AppModule);
//   const dataSource = app.get(DataSource);

//   try {
//     // 1. Создаем категории
//     console.log('📁 Создаем категории...');
//     const categories = await createCategories(dataSource);

//     // 2. Создаем пользователей
//     console.log('👥 Создаем пользователей...');
//     const users = await createUsers(dataSource);

//     // 3. Создаем объявления
//     console.log('📋 Создаем объявления...');
//     const listings = await createListings(dataSource, categories, users);

//     // 4. Создаем заказы
//     console.log('🛒 Создаем заказы...');
//     const orders = await createOrders(dataSource, listings, users);

//     // 5. Создаем отзывы
//     console.log('⭐ Создаем отзывы...');
//     await createReviews(dataSource, orders, users);

//     console.log('✅ Тестовые данные успешно созданы!');
//     console.log(`📊 Статистика:
//       • Пользователей: ${users.length}
//       • Категорий: ${categories.length}
//       • Объявлений: ${listings.length}
//       • Заказов: ${orders.length}
//     `);

//     console.log(`
//     🔑 Тестовые аккаунты:
//     • Админ: admin@acchub.com / admin123
//     • Модератор: moderator@acchub.com / mod123
//     • Продавец 1: seller1@acchub.com / seller123
//     • Продавец 2: seller2@acchub.com / seller123
//     • Покупатель: buyer1@acchub.com / buyer123
//     `);
//   } catch (error) {
//     console.error('❌ Ошибка при создании тестовых данных:', error);
//   } finally {
//     await app.close();
//     console.log('👋 Скрипт завершен.');
//   }
// }

// async function createCategories(dataSource: DataSource) {
//   const categoryRepository = dataSource.getRepository(Category);

//   const categoriesData = [
//     { name: 'Steam аккаунты', slug: 'steam', icon: 'steam', color: '#171a21' },
//     { name: 'CS2 / CS:GO', slug: 'cs2', icon: 'gamepad', color: '#e6ac00' },
//     {
//       name: 'Valorant',
//       slug: 'valorant',
//       icon: 'crosshairs',
//       color: '#fa4454',
//     },
//     {
//       name: 'Instagram',
//       slug: 'instagram',
//       icon: 'instagram',
//       color: '#e1306c',
//     },
//     { name: 'Telegram', slug: 'telegram', icon: 'telegram', color: '#0088cc' },
//     { name: 'Spotify', slug: 'spotify', icon: 'spotify', color: '#1db954' },
//     {
//       name: 'YouTube Premium',
//       slug: 'youtube',
//       icon: 'youtube',
//       color: '#ff0000',
//     },
//     { name: 'Netflix', slug: 'netflix', icon: 'film', color: '#e50914' },
//     { name: 'Discord', slug: 'discord', icon: 'discord', color: '#5865f2' },
//     { name: 'Fortnite', slug: 'fortnite', icon: 'mask', color: '#00bbf9' },
//   ];

//   const categories = [];

//   for (const catData of categoriesData) {
//     try {
//       // Проверяем существует ли категория
//       const existing = await categoryRepository.findOne({
//         where: { slug: catData.slug },
//       });

//       if (!existing) {
//         const category = categoryRepository.create(catData);
//         await categoryRepository.save(category);
//         categories.push(category);
//         console.log(`✅ Создана категория: ${catData.name}`);
//       } else {
//         categories.push(existing);
//         console.log(`⚠️  Категория уже существует: ${catData.name}`);
//       }
//     } catch (error) {
//       console.error(
//         `❌ Ошибка создания категории ${catData.name}:`,
//         error.message,
//       );
//     }
//   }

//   return categories;
// }

// async function createUsers(dataSource: DataSource) {
//   const userRepository = dataSource.getRepository(User);

//   const usersData = [
//     // Администраторы
//     {
//       email: 'admin@acchub.com',
//       username: 'admin',
//       password: '$2b$10$K7VqXyYQJ9RZ5wZ8VWQqQeQJ8VWQqQeQJ8VWQqQeQJ8VWQqQeQJ8VW', // admin123
//       role: Role.ADMIN,
//       profile: {
//         avatar: 'https://i.pravatar.cc/150?img=1',
//         phone: '+7 (999) 123-45-67',
//         location: 'Москва',
//         bio: 'Администратор системы',
//       },
//       isActive: true,
//       emailVerified: true,
//     },
//     {
//       email: 'moderator@acchub.com',
//       username: 'moderator',
//       password: '$2b$10$K7VqXyYQJ9RZ5wZ8VWQqQeQJ8VWQqQeQJ8VWQqQeQJ8VWQqQeQJ8VW', // mod123
//       role: Role.MODERATOR,
//       profile: {
//         avatar: 'https://i.pravatar.cc/150?img=2',
//         phone: '+7 (999) 234-56-78',
//         location: 'Санкт-Петербург',
//         bio: 'Модератор контента',
//       },
//       isActive: true,
//       emailVerified: true,
//     },

//     // Продавцы
//     {
//       email: 'seller1@acchub.com',
//       username: 'GamerPro',
//       password: '$2b$10$K7VqXyYQJ9RZ5wZ8VWQqQeQJ8VWQqQeQJ8VWQqQeQJ8VWQqQeQJ8VW', // seller123
//       role: Role.USER,
//       profile: {
//         avatar: 'https://i.pravatar.cc/150?img=3',
//         phone: '+7 (999) 345-67-89',
//         location: 'Новосибирск',
//         bio: 'Продаю игровые аккаунты с 2018 года',
//       },
//       isActive: true,
//       emailVerified: true,
//     },
//     {
//       email: 'seller2@acchub.com',
//       username: 'SteamMaster',
//       password: '$2b$10$K7VqXyYQJ9RZ5wZ8VWQqQeQJ8VWQqQeQJ8VWQqQeQJ8VWQqQeQJ8VW', // seller123
//       role: Role.USER,
//       profile: {
//         avatar: 'https://i.pravatar.cc/150?img=4',
//         phone: '+7 (999) 456-78-90',
//         location: 'Екатеринбург',
//         bio: 'Специализируюсь на Steam аккаунтах',
//       },
//       isActive: true,
//       emailVerified: true,
//     },
//     {
//       email: 'seller3@acchub.com',
//       username: 'SocialKing',
//       password: '$2b$10$K7VqXyYQJ9RZ5wZ8VWQqQeQJ8VWQqQeQJ8VWQqQeQJ8VWQqQeQJ8VW', // seller123
//       role: Role.USER,
//       profile: {
//         avatar: 'https://i.pravatar.cc/150?img=5',
//         phone: '+7 (999) 567-89-01',
//         location: 'Казань',
//         bio: 'Аккаунты в соцсетях и подписки',
//       },
//       isActive: true,
//       emailVerified: true,
//     },

//     // Покупатели
//     {
//       email: 'buyer1@acchub.com',
//       username: 'AlexPlay',
//       password: '$2b$10$K7VqXyYQJ9RZ5wZ8VWQqQeQJ8VWQqQeQJ8VWQqQeQJ8VWQqQeQJ8VW', // buyer123
//       role: Role.USER,
//       profile: {
//         avatar: 'https://i.pravatar.cc/150?img=6',
//         phone: '+7 (999) 678-90-12',
//         location: 'Краснодар',
//         bio: 'Люблю игры и новые аккаунты',
//       },
//       isActive: true,
//       emailVerified: true,
//     },
//     {
//       email: 'buyer2@acchub.com',
//       username: 'StreamGirl',
//       password: '$2b$10$K7VqXyYQJ9RZ5wZ8VWQqQeQJ8VWQqQeQJ8VWQqQeQJ8VWQqQeQJ8VW', // buyer123
//       role: Role.USER,
//       profile: {
//         avatar: 'https://i.pravatar.cc/150?img=7',
//         phone: '+7 (999) 789-01-23',
//         location: 'Владивосток',
//         bio: 'Стример, нужны аккаунты для контента',
//       },
//       isActive: true,
//       emailVerified: true,
//     },
//     {
//       email: 'buyer3@acchub.com',
//       username: 'BusinessMan',
//       password: '$2b$10$K7VqXyYQJ9RZ5wZ8VWQqQeQJ8VWQqQeQJ8VWQqQeQJ8VWQqQeQJ8VW', // buyer123
//       role: Role.USER,
//       profile: {
//         avatar: 'https://i.pravatar.cc/150?img=8',
//         phone: '+7 (999) 890-12-34',
//         location: 'Сочи',
//         bio: 'Покупаю для бизнеса',
//       },
//       isActive: true,
//       emailVerified: true,
//     },
//   ];

//   const users = [];

//   for (const userData of usersData) {
//     try {
//       // Проверяем существует ли пользователь
//       const existing = await userRepository.findOne({
//         where: { email: userData.email },
//       });

//       if (!existing) {
//         const user = userRepository.create(userData);
//         await userRepository.save(user);
//         users.push(user);
//         console.log(
//           `✅ Создан пользователь: ${userData.username} (${userData.role})`,
//         );
//       } else {
//         users.push(existing);
//         console.log(`⚠️  Пользователь уже существует: ${userData.username}`);
//       }
//     } catch (error) {
//       console.error(
//         `❌ Ошибка создания пользователя ${userData.username}:`,
//         error.message,
//       );
//     }
//   }

//   return users;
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
//       u.username.includes('Master') ||
//       u.username.includes('King'),
//   );

//   const listingsData = [
//     // CS2/CS:GO
//     {
//       title: 'CS2 | Global Elite, 5000+ часов, 15+ скинов',
//       description:
//         'Аккаунт CS2 с рангом Global Elite. Более 5000 часов игры, коллекция из 15+ редких скинов включая Dragon Lore, Howl. Полный доступ, привязана почта.',
//       price: 349,
//       stock: 1,
//       categorySlug: 'cs2',
//       images: ['cs2_1.jpg'],
//     },
//     {
//       title: 'CS2 | Supreme First Class с ножом Butterfly',
//       description:
//         'Supreme First Class аккаунт с ножом Butterfly Knife. 2500 часов игры, Prime статус. Аккаунт чистый, без банов.',
//       price: 199,
//       stock: 3,
//       categorySlug: 'cs2',
//       images: ['cs2_2.jpg'],
//     },

//     // Steam
//     {
//       title: 'Steam аккаунт | 150+ игр, Level 100',
//       description:
//         'Премиум Steam аккаунт с более чем 150 играми включая AAA-тайтлы. Уровень 100, множество достижений.',
//       price: 499,
//       stock: 1,
//       categorySlug: 'steam',
//       images: ['steam_1.jpg'],
//     },

//     // Valorant
//     {
//       title: 'Valorant | Radiant, All Agents, Premium Skins',
//       description:
//         'Аккаунт Valorant с рангом Radiant. Все агенты разблокированы, коллекция премиальных скинов на все оружие.',
//       price: 299,
//       stock: 2,
//       categorySlug: 'valorant',
//       images: ['valorant_1.jpg'],
//     },

//     // Instagram
//     {
//       title: 'Instagram | 50K подписчиков, Гейминг ниша',
//       description:
//         'Instagram аккаунт с 50,000 реальных подписчиков. Ниша: гейминг. Ежедневная активность, возможность монетизации.',
//       price: 450,
//       stock: 1,
//       categorySlug: 'instagram',
//       images: ['instagram_1.jpg'],
//     },
//     {
//       title: 'Instagram | 10K подписчиков, Мода',
//       description:
//         'Модный Instagram аккаунт с 10,000 подписчиков. Качественный контент, высокая вовлеченность.',
//       price: 150,
//       stock: 2,
//       categorySlug: 'instagram',
//       images: ['instagram_2.jpg'],
//     },

//     // Telegram
//     {
//       title: 'Telegram канал | 100K подписчиков, IT тематика',
//       description:
//         'Telegram канал с 100,000 подписчиков. Тематика: IT, программирование, технологии. Высокая активность.',
//       price: 800,
//       stock: 1,
//       categorySlug: 'telegram',
//       images: ['telegram_1.jpg'],
//     },

//     // Spotify
//     {
//       title: 'Spotify Premium Family | 6 слотов',
//       description:
//         'Spotify Premium Family подписка на 6 человек. Полный доступ ко всем функциям Premium. Гарантия 3 месяца.',
//       price: 89,
//       stock: 5,
//       categorySlug: 'spotify',
//       images: ['spotify_1.jpg'],
//     },

//     // YouTube
//     {
//       title: 'YouTube Premium | Family план',
//       description:
//         'YouTube Premium Family подписка. Без рекламы, оффлайн просмотр, YouTube Music. 6 слотов.',
//       price: 120,
//       stock: 4,
//       categorySlug: 'youtube',
//       images: ['youtube_1.jpg'],
//     },

//     // Netflix
//     {
//       title: 'Netflix Premium UHD | 4K, 4 профиля',
//       description:
//         'Netflix Premium подписка с UHD качеством. 4 отдельных профиля, все регионы.',
//       price: 180,
//       stock: 3,
//       categorySlug: 'netflix',
//       images: ['netflix_1.jpg'],
//     },

//     // Discord
//     {
//       title: 'Discord Nitro | Годовой',
//       description:
//         'Discord Nitro подписка на год. Анимированные аватары, повышенный лимит загрузки, кастомный тег.',
//       price: 99,
//       stock: 10,
//       categorySlug: 'discord',
//       images: ['discord_1.jpg'],
//     },

//     // Fortnite
//     {
//       title: 'Fortnite | Все скины сезонов 1-10',
//       description:
//         'Аккаунт Fortnite с коллекцией всех скинов с 1 по 10 сезон. Редкие скины, множество эмоций.',
//       price: 350,
//       stock: 1,
//       categorySlug: 'fortnite',
//       images: ['fortnite_1.jpg'],
//     },
//   ];

//   const listings = [];

//   for (let i = 0; i < listingsData.length; i++) {
//     const listingData = listingsData[i];
//     const seller = sellers[i % sellers.length];
//     const category =
//       categories.find((c) => c.slug === listingData.categorySlug) ||
//       categories[0];

//     try {
//       const listing = listingRepository.create({
//         title: listingData.title,
//         description: listingData.description,
//         price: listingData.price,
//         stock: listingData.stock,
//         categoryId: category.id,
//         sellerId: seller.id,
//         status: ListingStatus.ACTIVE,
//         images: listingData.images,
//         metadata: {
//           verified: true,
//           warranty: 30,
//           deliveryType: 'instant',
//         },
//       });

//       await listingRepository.save(listing);
//       listings.push(listing);
//       console.log(
//         `✅ Создано объявление: ${listingData.title} ($${listingData.price})`,
//       );
//     } catch (error) {
//       console.error(
//         `❌ Ошибка создания объявления ${listingData.title}:`,
//         error.message,
//       );
//     }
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
//       u.username.includes('Stream') ||
//       u.username.includes('Business'),
//   );

//   const orders = [];

//   // Создаем несколько завершенных заказов
//   for (let i = 0; i < Math.min(6, listings.length); i++) {
//     const listing = listings[i];
//     const buyer = buyers[i % buyers.length];

//     // Пропускаем если покупатель - продавец
//     if (listing.sellerId === buyer.id) continue;

//     try {
//       const order = orderRepository.create({
//         buyerId: buyer.id,
//         sellerId: listing.sellerId,
//         listingId: listing.id,
//         amount: listing.price,
//         quantity: 1,
//         status: OrderStatus.COMPLETED,
//         completedAt: new Date(),
//         accountData: JSON.stringify({
//           login: `user_${i}_${Date.now()}`,
//           password: `SecurePass${i}!@#`,
//           email: `recovery_${i}@example.com`,
//           notes: 'Пожалуйста, смените пароль после получения',
//         }),
//         metadata: {
//           paymentMethod: 'card',
//           transactionId: `txn_${Date.now()}_${i}`,
//           deliveryTime: 'instant',
//         },
//       });

//       await orderRepository.save(order);
//       orders.push(order);
//       console.log(
//         `✅ Создан заказ: ${listing.title.slice(0, 30)}... → ${buyer.username}`,
//       );
//     } catch (error) {
//       console.error(`❌ Ошибка создания заказа:`, error.message);
//     }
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

//     try {
//       const review = reviewRepository.create({
//         reviewerId: buyer.id,
//         revieweeId: seller.id,
//         orderId: order.id,
//         listingId: order.listingId,
//         rating: Math.floor(Math.random() * 2) + 4, // 4 или 5 звезд
//         comment: [
//           'Отличный продавец! Все быстро и четко.',
//           'Аккаунт полностью соответствует описанию. Рекомендую!',
//           'Быстрая сделка, приятно иметь дело.',
//           'Все честно, аккаунт рабочий. Спасибо!',
//           'Профессиональный подход, буду обращаться еще.',
//           'Супер! Получил аккаунт через 5 минут после оплаты.',
//         ][Math.floor(Math.random() * 6)],
//         tags: ['Быстрая доставка', 'Качественный товар', 'Надежный продавец'],
//         isVerified: true,
//         helpfulCount: Math.floor(Math.random() * 10),
//       });

//       await reviewRepository.save(review);
//       console.log(
//         `✅ Создан отзыв от ${buyer.username} для ${seller.username}`,
//       );
//     } catch (error) {
//       console.error(`❌ Ошибка создания отзыва:`, error.message);
//     }
//   }
// }

// // Запускаем скрипт
// bootstrap().catch(console.error);
