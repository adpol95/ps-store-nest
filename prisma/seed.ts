import "dotenv/config";
import { PrismaClient, ProductType, NewsCategory, Platform } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const games = [
  {
    title: "God of War Ragnarök",
    slug: "god-of-war-ragnarok",
    coverUrl:
      "https://image.api.playstation.com/vulcan/ap/rnd/202207/1210/4xJ8XB3bi888QTLZYdl7Oi0s.png",
    price: 69.99,
    details: {
      developer: "Santa Monica Studio",
      rating: 4.9,
      ageRating: "18+",
      genres: ["Action", "Adventure"],
      platforms: [Platform.PS5, Platform.PS4],
    },
  },
  {
    title: "Marvel's Spider-Man 2",
    slug: "marvels-spider-man-2",
    coverUrl:
      "https://image.api.playstation.com/vulcan/ap/rnd/202306/1219/1c7b75d8ed9271516546560d219ad0b22ee0a263b4537bd8.png",
    price: 69.99,
    details: {
      developer: "Insomniac Games",
      rating: 4.8,
      ageRating: "16+",
      genres: ["Action", "Open World"],
      platforms: [Platform.PS5],
    },
  },
  {
    title: "The Last of Us Part II Remastered",
    slug: "the-last-of-us-part-2-remastered",
    coverUrl:
      "https://image.api.playstation.com/vulcan/ap/rnd/202311/1717/2a65f82605f4c1253a3245f2c27651153e14c81548e87804.png",
    price: 49.99,
    details: {
      developer: "Naughty Dog",
      rating: 4.7,
      ageRating: "18+",
      genres: ["Action", "Survival", "Horror"],
      platforms: [Platform.PS5],
    },
  },
  {
    title: "Elden Ring",
    slug: "elden-ring",
    coverUrl:
      "https://image.api.playstation.com/vulcan/ap/rnd/202110/2000/aGhopp3MHppi7kooGE2Dtt8C.png",
    price: 59.99,
    details: {
      developer: "FromSoftware",
      rating: 4.9,
      ageRating: "16+",
      genres: ["RPG", "Action"],
      platforms: [Platform.PS5, Platform.PS4],
    },
  },
  {
    title: "Astro Bot",
    slug: "astro-bot",
    coverUrl:
      "https://image.api.playstation.com/vulcan/ap/rnd/202406/0500/8f15268257b878597757fcc5f2c9545840867bc71fc863b1.png",
    price: 59.99,
    details: {
      developer: "Team ASOBI",
      rating: 4.9,
      ageRating: "7+",
      genres: ["Platformer", "Adventure"],
      platforms: [Platform.PS5],
    },
  },
];

const hardwareAndAccessories = [
  {
    title: "PlayStation 5 Pro Console",
    slug: "playstation-5-pro",
    coverUrl:
      "https://media.direct.playstation.com/is/image/sierialto/ps5-pro-console-hero-1",
    price: 699.99,
    type: ProductType.CONSOLE,
  },
  {
    title: "PlayStation 5 Slim Digital Edition",
    slug: "playstation-5-slim-digital",
    coverUrl:
      "https://media.direct.playstation.com/is/image/sierialto/ps5-slim-digital-hero-1",
    price: 449.99,
    type: ProductType.CONSOLE,
  },
  {
    title: "DualSense Wireless Controller — Midnight Black",
    slug: "dualsense-midnight-black",
    coverUrl:
      "https://media.direct.playstation.com/is/image/sierialto/dualsense-midnight-black-hero-1",
    price: 69.99,
    type: ProductType.ACCESSORY,
  },
  {
    title: "PULSE Elite Wireless Headset",
    slug: "pulse-elite-wireless-headset",
    coverUrl:
      "https://media.direct.playstation.com/is/image/sierialto/pulse-elite-headset-hero-1",
    price: 149.99,
    type: ProductType.ACCESSORY,
  },
];

const newsList = [
  {
    title: "PlayStation 5 Pro: Enhanced Ray Tracing and PSSR Upscaling",
    slug: "ps5-pro-pssr-ray-tracing",
    category: NewsCategory.PS5,
    coverUrl: "https://blog.playstation.com/tachyon/2024/09/ps5-pro-cover.jpg",
    headerTitle: "Hardware Deep Dive",
    authorName: "Hideaki Nishino",
    authorDescription: "CEO, Platform Business Group",
    mainImgs: [
      "https://blog.playstation.com/tachyon/2024/09/ps5-pro-1.jpg",
      "https://blog.playstation.com/tachyon/2024/09/ps5-pro-2.jpg",
    ],
    content: {
      blocks: [
        {
          type: "paragraph",
          text: "PlayStation 5 Pro introduces an upgraded GPU, advanced ray tracing, and AI-driven PlayStation Spectral Super Resolution.",
        },
        {
          type: "paragraph",
          text: "Over 50 titles are receiving PS5 Pro Enhanced updates at launch.",
        },
      ],
    },
    publishedAt: new Date("2026-11-01T12:00:00.000Z"),
  },
  {
    title: "PlayStation Plus Monthly Games Lineup",
    slug: "ps-plus-monthly-games-november",
    category: NewsCategory.PS_PLUS,
    coverUrl: "https://blog.playstation.com/tachyon/2024/10/ps-plus-cover.jpg",
    headerTitle: "PS Plus",
    authorName: "Adam Michel",
    authorDescription: "Director, Content Acquisition & Operations",
    mainImgs: ["https://blog.playstation.com/tachyon/2024/10/ps-plus-1.jpg"],
    content: {
      blocks: [
        {
          type: "paragraph",
          text: "Essential, Extra, and Premium members can claim this month's curated selection of PS5 and PS4 titles.",
        },
      ],
    },
    publishedAt: new Date("2026-11-05T15:00:00.000Z"),
  },
  {
    title: "PS VR2 PC Adapter Support & Upcoming VR Titles",
    slug: "ps-vr2-pc-adapter-titles",
    category: NewsCategory.PS_VR2,
    coverUrl: "https://blog.playstation.com/tachyon/2024/08/psvr2-cover.jpg",
    headerTitle: "Virtual Reality",
    authorName: "PS Blog Team",
    mainImgs: ["https://blog.playstation.com/tachyon/2024/08/psvr2-1.jpg"],
    content: {
      blocks: [
        {
          type: "paragraph",
          text: "Experience expansive VR worlds on both PS5 and SteamVR with the official PlayStation VR2 PC Adapter.",
        },
      ],
    },
    publishedAt: new Date("2026-11-10T10:00:00.000Z"),
  },
];

async function main() {
  console.log("Seeding products (games)...");
  for (const game of games) {
    await prisma.product.upsert({
      where: { slug: game.slug },
      update: {},
      create: {
        title: game.title,
        slug: game.slug,
        coverUrl: game.coverUrl,
        price: game.price,
        type: ProductType.GAME,
        gameDetails: {
          create: game.details,
        },
      },
    });
  }

  console.log("Seeding hardware & accessories...");
  await prisma.product.createMany({
    data: hardwareAndAccessories,
    skipDuplicates: true,
  });

  console.log("Seeding news...");
  await prisma.news.createMany({
    data: newsList,
    skipDuplicates: true,
  });

  console.log("Seeding completed.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
