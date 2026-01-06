// import { NestFactory } from '@nestjs/core';
// import { AppModule } from '../app.module';
// import { UsersService } from '../modules/users/users.service';
// import { CategoriesService } from '../modules/categories/categories.service';
// import { ListingsService } from '../modules/listings/listings.service';
// import { OrdersService } from '../modules/orders/orders.service';
// import { ReviewsService } from '../modules/reviews/reviews.service';
// import * as bcrypt from 'bcrypt';
// import { Role } from '../common/enums/role.enum';
// import { ListingStatus } from '../common/enums/listing-status.enum';
// import { OrderStatus } from '../entities/order.entity';

// async function seedDatabase() {
//   console.log('🚀 Начинаем заполнение базы тестовыми данными...');

//   const app = await NestFactory.createApplicationContext(AppModule);

//   const usersService = app.get(UsersService);
//   const categoriesService = app.get(CategoriesService);
//   const listingsService = app.get(ListingsService);
//   const ordersService = app.get(OrdersService);
//   const reviewsService = app.get(ReviewsService);

//   try {
//     // 1. Очищаем существующие данные (осторожно!)
//     console.log('🧹 Очистка старых данных...');
//     // В реальном проекте нужно быть осторожным с очисткой!
//     // Для тестовой среды можно очищать, для продакшена - не рекомендуется

//     // 2. Создаем категории
//     console.log('📁 Создаем категории...');
//     const categories = await createCategories(categoriesService);

//     // 3. Создаем пользователей
//     console.log('👥 Создаем пользователей...');
//     const users = await createUsers(usersService);

//     // 4. Создаем объявления
//     console.log('📋 Создаем объявления...');
//     const listings = await createListings(listingsService, categories, users);

//     // 5. Создаем заказы
//     console.log('🛒 Создаем заказы...');
//     const orders = await createOrders(ordersService, listings, users);

//     // 6. Создаем отзывы
//     console.log('⭐ Создаем отзывы...');
//     await createReviews(reviewsService, orders, users);

//     console.log('✅ Тестовые данные успешно созданы!');
//     console.log(`📊 Статистика:
//       • Пользователей: ${users.length}
//       • Категорий: ${categories.length}
//       • Объявлений: ${listings.length}
//       • Заказов: ${orders.length}
//     `);
//   } catch (error) {
//     console.error('❌ Ошибка при создании тестовых данных:', error);
//   } finally {
//     await app.close();
//     console.log('👋 Скрипт завершен.');
//   }
// }

// // Функции для создания данных
// async function createCategories(service: CategoriesService) {
//   const categoriesData = [
//     // Steam и игры
//     { name: 'Steam аккаунты', slug: 'steam', icon: 'steam', color: '#171a21' },
//     {
//       name: 'CS2 / CS:GO',
//       slug: 'cs2',
//       icon: 'gamepad',
//       color: '#e6ac00',
//       parentSlug: 'steam',
//     },
//     {
//       name: 'Dota 2',
//       slug: 'dota2',
//       icon: 'sword',
//       color: '#d32f2f',
//       parentSlug: 'steam',
//     },
//     {
//       name: 'Valorant',
//       slug: 'valorant',
//       icon: 'crosshairs',
//       color: '#fa4454',
//     },
//     { name: 'Fortnite', slug: 'fortnite', icon: 'mask', color: '#00bbf9' },
//     { name: 'Minecraft', slug: 'minecraft', icon: 'cube', color: '#6a994e' },

//     // Социальные сети
//     {
//       name: 'Социальные сети',
//       slug: 'social',
//       icon: 'users',
//       color: '#4361ee',
//     },
//     {
//       name: 'Instagram',
//       slug: 'instagram',
//       icon: 'instagram',
//       color: '#e1306c',
//       parentSlug: 'social',
//     },
//     {
//       name: 'Telegram',
//       slug: 'telegram',
//       icon: 'telegram',
//       color: '#0088cc',
//       parentSlug: 'social',
//     },
//     {
//       name: 'Discord',
//       slug: 'discord',
//       icon: 'discord',
//       color: '#5865f2',
//       parentSlug: 'social',
//     },
//     {
//       name: 'VK',
//       slug: 'vk',
//       icon: 'vk',
//       color: '#4c75a3',
//       parentSlug: 'social',
//     },

//     // Подписки и сервисы
//     {
//       name: 'Подписки',
//       slug: 'subscriptions',
//       icon: 'crown',
//       color: '#ff9e00',
//     },
//     {
//       name: 'Spotify',
//       slug: 'spotify',
//       icon: 'spotify',
//       color: '#1db954',
//       parentSlug: 'subscriptions',
//     },
//     {
//       name: 'YouTube Premium',
//       slug: 'youtube',
//       icon: 'youtube',
//       color: '#ff0000',
//       parentSlug: 'subscriptions',
//     },
//     {
//       name: 'Netflix',
//       slug: 'netflix',
//       icon: 'film',
//       color: '#e50914',
//       parentSlug: 'subscriptions',
//     },
//     {
//       name: 'Twitch',
//       slug: 'twitch',
//       icon: 'twitch',
//       color: '#9146ff',
//       parentSlug: 'subscriptions',
//     },

//     // Другое
//     {
//       name: 'Образовательные',
//       slug: 'education',
//       icon: 'graduation-cap',
//       color: '#7209b7',
//     },
//     { name: 'Рабочие', slug: 'work', icon: 'briefcase', color: '#3a86ff' },
//     { name: 'Разное', slug: 'other', icon: 'boxes', color: '#6c757d' },
//   ];

//   const categories = [];

//   // Сначала создаем родительские категории
//   for (const catData of categoriesData.filter((c) => !c.parentSlug)) {
//     try {
//       const category = await service.create({
//         name: catData.name,
//         slug: catData.slug,
//         icon: catData.icon,
//         color: catData.color,
//         description: `Покупка и продажа ${catData.name.toLowerCase()}`,
//       });
//       categories.push(category);
//       console.log(`✅ Создана категория: ${catData.name}`);
//     } catch (error) {
//       console.log(`⚠️  Категория ${catData.name} уже существует`);
//     }
//   }

//   // Затем создаем дочерние категории
//   for (const catData of categoriesData.filter((c) => c.parentSlug)) {
//     try {
//       const parent = categories.find((c) => c.slug === catData.parentSlug);
//       if (parent) {
//         const category = await service.create({
//           name: catData.name,
//           slug: catData.slug,
//           icon: catData.icon,
//           color: catData.color,
//           description: `Покупка и продажа ${catData.name.toLowerCase()}`,
//           parentId: parent.id,
//         });
//         categories.push(category);
//         console.log(
//           `✅ Создана подкатегория: ${catData.name} → ${parent.name}`,
//         );
//       }
//     } catch (error) {
//       console.log(`⚠️  Подкатегория ${catData.name} уже существует`);
//     }
//   }

//   return categories;
// }

// async function createUsers(service: UsersService) {
//   const usersData = [
//     // Администраторы
//     {
//       email: 'admin@acchub.com',
//       username: 'admin',
//       password: 'admin123',
//       role: Role.ADMIN,
//       profile: {
//         avatar: 'https://i.pravatar.cc/150?img=1',
//         phone: '+7 (999) 123-45-67',
//         location: 'Москва',
//         bio: 'Администратор системы',
//       },
//     },
//     {
//       email: 'moderator@acchub.com',
//       username: 'moderator',
//       password: 'mod123',
//       role: Role.MODERATOR,
//       profile: {
//         avatar: 'https://i.pravatar.cc/150?img=2',
//         phone: '+7 (999) 234-56-78',
//         location: 'Санкт-Петербург',
//         bio: 'Модератор контента',
//       },
//     },

//     // Продавцы
//     {
//       email: 'seller1@acchub.com',
//       username: 'GamerPro',
//       password: 'seller123',
//       role: Role.USER,
//       profile: {
//         avatar: 'https://i.pravatar.cc/150?img=3',
//         phone: '+7 (999) 345-67-89',
//         location: 'Новосибирск',
//         bio: 'Продаю игровые аккаунты с 2018 года',
//       },
//     },
//     {
//       email: 'seller2@acchub.com',
//       username: 'SteamMaster',
//       password: 'seller123',
//       role: Role.USER,
//       profile: {
//         avatar: 'https://i.pravatar.cc/150?img=4',
//         phone: '+7 (999) 456-78-90',
//         location: 'Екатеринбург',
//         bio: 'Специализируюсь на Steam аккаунтах',
//       },
//     },
//     {
//       email: 'seller3@acchub.com',
//       username: 'SocialKing',
//       password: 'seller123',
//       role: Role.USER,
//       profile: {
//         avatar: 'https://i.pravatar.cc/150?img=5',
//         phone: '+7 (999) 567-89-01',
//         location: 'Казань',
//         bio: 'Аккаунты в соцсетях и подписки',
//       },
//     },

//     // Покупатели
//     {
//       email: 'buyer1@acchub.com',
//       username: 'AlexPlay',
//       password: 'buyer123',
//       role: Role.USER,
//       profile: {
//         avatar: 'https://i.pravatar.cc/150?img=6',
//         phone: '+7 (999) 678-90-12',
//         location: 'Краснодар',
//         bio: 'Люблю игры и новые аккаунты',
//       },
//     },
//     {
//       email: 'buyer2@acchub.com',
//       username: 'StreamGirl',
//       password: 'buyer123',
//       role: Role.USER,
//       profile: {
//         avatar: 'https://i.pravatar.cc/150?img=7',
//         phone: '+7 (999) 789-01-23',
//         location: 'Владивосток',
//         bio: 'Стример, нужны аккаунты для контента',
//       },
//     },
//     {
//       email: 'buyer3@acchub.com',
//       username: 'BusinessMan',
//       password: 'buyer123',
//       role: Role.USER,
//       profile: {
//         avatar: 'https://i.pravatar.cc/150?img=8',
//         phone: '+7 (999) 890-12-34',
//         location: 'Сочи',
//         bio: 'Покупаю для бизнеса',
//       },
//     },

//     // Обычные пользователи
//     {
//       email: 'user1@acchub.com',
//       username: 'GamerX',
//       password: 'user123',
//       role: Role.USER,
//       profile: {
//         avatar: 'https://i.pravatar.cc/150?img=9',
//         phone: '+7 (999) 901-23-45',
//         location: 'Ростов-на-Дону',
//         bio: 'Просто люблю игры',
//       },
//     },
//     {
//       email: 'user2@acchub.com',
//       username: 'MusicLover',
//       password: 'user123',
//       role: Role.USER,
//       profile: {
//         avatar: 'https://i.pravatar.cc/150?img=10',
//         phone: '+7 (999) 012-34-56',
//         location: 'Уфа',
//         bio: 'Обожаю музыку',
//       },
//     },
//   ];

//   const users = [];

//   for (const userData of usersData) {
//     try {
//       const hashedPassword = await bcrypt.hash(userData.password, 10);

//       const user = await service.create({
//         email: userData.email,
//         username: userData.username,
//         password: hashedPassword,
//         role: userData.role,
//         profile: userData.profile,
//         isActive: true,
//         emailVerified: true,
//       });

//       users.push(user);
//       console.log(
//         `✅ Создан пользователь: ${userData.username} (${userData.role})`,
//       );
//     } catch (error) {
//       console.log(`⚠️  Пользователь ${userData.username} уже существует`);
//     }
//   }

//   return users;
// }

// async function createListings(
//   service: ListingsService,
//   categories: any[],
//   users: any[],
// ) {
//   const listingsData = [
//     // CS2/CS:GO
//     {
//       title: 'CS2 | Global Elite, 5000+ часов, 15+ скинов',
//       description:
//         'Аккаунт CS2 с рангом Global Elite. Более 5000 часов игры, коллекция из 15+ редких скинов включая Dragon Lore, Howl. Полный доступ, привязана почта. Гарантия безопасности.',
//       price: 349,
//       stock: 1,
//       status: ListingStatus.ACTIVE,
//       images: ['cs2_1.jpg', 'cs2_2.jpg'],
//     },
//     {
//       title: 'CS2 | Supreme, 2500 часов, Knife',
//       description:
//         'Supreme First Class аккаунт с ножом Butterfly Knife. 2500 часов игры, Prime статус, все операции куплены. Аккаунт чистый, без банов.',
//       price: 199,
//       stock: 3,
//       status: ListingStatus.ACTIVE,
//       images: ['cs2_3.jpg'],
//     },

//     // Steam
//     {
//       title: 'Steam аккаунт | 150+ игр, Level 100',
//       description:
//         'Премиум Steam аккаунт с более чем 150 играми включая AAA-тайтлы. Уровень 100, множество достижений. Идеально для коллекционера.',
//       price: 499,
//       stock: 1,
//       status: ListingStatus.ACTIVE,
//       images: ['steam_1.jpg'],
//     },

//     // Valorant
//     {
//       title: 'Valorant | Radiant, All Agents, Premium Skins',
//       description:
//         'Аккаунт Valorant с рангом Radiant. Все агенты разблокированы, коллекция премиальных скинов на все оружие. Привязан Riot аккаунт.',
//       price: 299,
//       stock: 2,
//       status: ListingStatus.ACTIVE,
//       images: ['valorant_1.jpg'],
//     },

//     // Instagram
//     {
//       title: 'Instagram | 50K подписчиков, Активный',
//       description:
//         'Instagram аккаунт с 50,000 реальных подписчиков. Ниша: гейминг. Ежедневная активность, возможность монетизации. Полный доступ.',
//       price: 450,
//       stock: 1,
//       status: ListingStatus.ACTIVE,
//       images: ['instagram_1.jpg'],
//     },
//     {
//       title: 'Instagram | 10K, Fashion ниша',
//       description:
//         'Модный Instagram аккаунт с 10,000 подписчиков. Качественный контент, высокая вовлеченность. Идеально для брендов одежды.',
//       price: 150,
//       stock: 2,
//       status: ListingStatus.ACTIVE,
//       images: ['instagram_2.jpg'],
//     },

//     // Telegram
//     {
//       title: 'Telegram канал | 100K подписчиков, IT тематика',
//       description:
//         'Telegram канал с 100,000 подписчиков. Тематика: IT, программирование, технологии. Высокая активность, возможность рекламы.',
//       price: 800,
//       stock: 1,
//       status: ListingStatus.ACTIVE,
//       images: ['telegram_1.jpg'],
//     },

//     // Spotify
//     {
//       title: 'Spotify Premium Family | 6 слотов',
//       description:
//         'Spotify Premium Family подписка на 6 человек. Полный доступ ко всем функциям Premium. Гарантия 3 месяца.',
//       price: 89,
//       stock: 5,
//       status: ListingStatus.ACTIVE,
//       images: ['spotify_1.jpg'],
//     },

//     // YouTube
//     {
//       title: 'YouTube Premium | Family план',
//       description:
//         'YouTube Premium Family подписка. Без рекламы, оффлайн просмотр, YouTube Music. 6 слотов, гарантия работы.',
//       price: 120,
//       stock: 4,
//       status: ListingStatus.ACTIVE,
//       images: ['youtube_1.jpg'],
//     },

//     // Netflix
//     {
//       title: 'Netflix Premium UHD | 4K, 4 профиля',
//       description:
//         'Netflix Premium подписка с UHD качеством. 4 отдельных профиля, все регионы. Гарантия замены при проблемах.',
//       price: 180,
//       stock: 3,
//       status: ListingStatus.ACTIVE,
//       images: ['netflix_1.jpg'],
//     },

//     // Discord
//     {
//       title: 'Discord Nitro | Годовой',
//       description:
//         'Discord Nitro подписка на год. Анимированные аватары, повышенный лимит загрузки, кастомный тег. Активация через гифт.',
//       price: 99,
//       stock: 10,
//       status: ListingStatus.ACTIVE,
//       images: ['discord_1.jpg'],
//     },

//     // Fortnite
//     {
//       title: 'Fortnite | Все скины сезонов 1-10',
//       description:
//         'Аккаунт Fortnite с коллекцией всех скинов с 1 по 10 сезон. Редкие скины, множество эмоций. Аккаунт Epic Games.',
//       price: 350,
//       stock: 1,
//       status: ListingStatus.ACTIVE,
//       images: ['fortnite_1.jpg'],
//     },

//     // Minecraft
//     {
//       title: 'Minecraft Java Edition | Официальный',
//       description:
//         'Официальный аккаунт Minecraft Java Edition. Полный доступ к игре, скинам, серверам. Смена ника доступна.',
//       price: 25,
//       stock: 8,
//       status: ListingStatus.ACTIVE,
//       images: ['minecraft_1.jpg'],
//     },

//     // Dota 2
//     {
//       title: 'Dota 2 | Divine, Все герои, Арканы',
//       description:
//         'Аккаунт Dota 2 с рангом Divine. Все герои разблокированы, коллекция арканов и премиум скинов. 4000+ часов.',
//       price: 220,
//       stock: 2,
//       status: ListingStatus.ACTIVE,
//       images: ['dota2_1.jpg'],
//     },

//     // Образовательные
//     {
//       title: 'Coursera Plus | Год доступа',
//       description:
//         'Coursera Plus подписка на год. Доступ ко всем курсам, специализациям, профессиональным сертификатам. Электронная почта.',
//       price: 399,
//       stock: 3,
//       status: ListingStatus.ACTIVE,
//       images: ['coursera_1.jpg'],
//     },
//   ];

//   const categoryMapping = {
//     cs2: ['cs2'],
//     steam: ['steam'],
//     valorant: ['valorant'],
//     instagram: ['instagram'],
//     telegram: ['telegram'],
//     spotify: ['spotify'],
//     youtube: ['youtube'],
//     netflix: ['netflix'],
//     discord: ['discord'],
//     fortnite: ['fortnite'],
//     minecraft: ['minecraft'],
//     dota2: ['dota2'],
//     coursera: ['education'],
//   };

//   const listings = [];
//   const sellers = users.filter(
//     (u) =>
//       u.username.includes('seller') ||
//       u.username.includes('Gamer') ||
//       u.username.includes('Master'),
//   );

//   for (let i = 0; i < listingsData.length; i++) {
//     const listingData = listingsData[i];
//     const seller = sellers[i % sellers.length];

//     // Определяем категорию
//     let categorySlug =
//       Object.keys(categoryMapping)[i % Object.keys(categoryMapping).length];
//     if (i >= Object.keys(categoryMapping).length) {
//       categorySlug = 'other';
//     }

//     const category =
//       categories.find((c) => c.slug === categorySlug) || categories[0];

//     try {
//       const listing = await service.create(
//         {
//           title: listingData.title,
//           description: listingData.description,
//           price: listingData.price,
//           stock: listingData.stock,
//           categoryId: category.id,
//           sellerId: seller.id,
//           status: listingData.status,
//           images: listingData.images,
//           metadata: {
//             game: category.name,
//             hours: Math.floor(Math.random() * 5000) + 100,
//             rating: (Math.random() * 1.5 + 3.5).toFixed(1),
//             verified: true,
//           },
//         },
//         seller,
//       );

//       listings.push(listing);
//       console.log(
//         `✅ Создано объявление: ${listingData.title} (${category.name})`,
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
//   service: OrdersService,
//   listings: any[],
//   users: any[],
// ) {
//   const buyers = users.filter(
//     (u) =>
//       u.username.includes('buyer') ||
//       u.username.includes('Alex') ||
//       u.username.includes('Stream'),
//   );
//   const orders = [];

//   // Создаем несколько завершенных заказов
//   for (let i = 0; i < Math.min(8, listings.length); i++) {
//     const listing = listings[i];
//     const buyer = buyers[i % buyers.length];

//     // Пропускаем если покупатель - продавец
//     if (listing.sellerId === buyer.id) continue;

//     try {
//       const order = await service.create(
//         {
//           listingId: listing.id,
//           quantity: 1,
//           notes: `Заказ тестовых данных #${i + 1}`,
//         },
//         buyer,
//       );

//       // Меняем статус заказа на завершенный
//       order.status = OrderStatus.COMPLETED;
//       order.completedAt = new Date();
//       order.accountData = `Данные аккаунта для заказа #${order.id}\nЛогин: test_user_${i}\nПароль: TestPass${i}!`;

//       await service['ordersRepository'].save(order); // Используем репозиторий напрямую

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
//   service: ReviewsService,
//   orders: any[],
//   users: any[],
// ) {
//   const reviews = [];

//   for (const order of orders) {
//     const buyer = users.find((u) => u.id === order.buyerId);
//     const seller = users.find((u) => u.id === order.sellerId);

//     if (!buyer || !seller) continue;

//     try {
//       const review = await service.create(
//         {
//           orderId: order.id,
//           rating: Math.floor(Math.random() * 2) + 4, // 4 или 5 звезд
//           comment: [
//             'Отличный продавец! Все быстро и четко.',
//             'Аккаунт полностью соответствует описанию. Рекомендую!',
//             'Быстрая сделка, приятно иметь дело.',
//             'Все честно, аккаунт рабочий. Спасибо!',
//             'Профессиональный подход, буду обращаться еще.',
//             'Супер! Получил аккаунт через 5 минут после оплаты.',
//             'Качество на высоте, продавец ответственный.',
//             'Отличный сервис, всем доволен.',
//           ][Math.floor(Math.random() * 8)],
//           tags: ['Быстрая доставка', 'Качественный товар', 'Надежный продавец'],
//         },
//         buyer,
//       );

//       reviews.push(review);
//       console.log(
//         `✅ Создан отзыв от ${buyer.username} для ${seller.username}`,
//       );
//     } catch (error) {
//       console.error(`❌ Ошибка создания отзыва:`, error.message);
//     }
//   }

//   return reviews;
// }

// // Запускаем скрипт
// seedDatabase().catch(console.error);
