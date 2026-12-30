const express = require("express");
const path = require("path");
const seedrandom = require("seedrandom");
const { fakerEN_US, fakerDE, fakerRU, ru } = require("@faker-js/faker");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, "public")));
app.use("/vendor", express.static(path.join(__dirname, "node_modules")));

const LOCALES = {
  en_US: fakerEN_US,
  de: fakerDE,
  ru: fakerRU,
};

function getProbabilisticCount(avg, rng) {
  const num = Math.max(0, Math.min(10, Number(avg) || 0));
  const base = Math.floor(num);
  const fraction = num - base;
  return base + (rng() < fraction ? 1 : 0);
}

function generateMovie(index, region, seed, likesAvg, reviewsAvg) {
  const faker = LOCALES[region] || LOCALES.en_US;

  const coreRng = seedrandom(`${region}:${seed}:${index}:core`);
  faker.seed(Math.floor(coreRng() * 1e9));

  const wordsCount = Math.floor(coreRng() * 3) + 1;
  const rawTitle = faker.lorem.words(wordsCount);
  const title = rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1);

  const actorsCount = Math.floor(coreRng() * 2) + 2;
  const actors = [];
  for (let i = 0; i < actorsCount; i++) {
    actors.push(faker.person.fullName());
  }

  const year = Math.floor(coreRng() * (2026 - 1975 + 1)) + 1975;

  const genreRaw = faker.music.genre();
  const genre = genreRaw.charAt(0).toUpperCase() + genreRaw.slice(1);

  const trailerConfig = {
    hue1: Math.floor(coreRng() * 360),
    hue2: Math.floor(coreRng() * 360),
    style: Math.floor(coreRng() * 4),
    tempo: Math.floor(coreRng() * 40) + 90,
    tagline: faker.lorem.sentence(4),
  };

  const likesRng = seedrandom(`${region}:${seed}:${index}:likes`);
  const likes = getProbabilisticCount(likesAvg, likesRng);

  const reviewsRng = seedrandom(`${region}:${seed}:${index}:reviews`);
  const reviewsCount = getProbabilisticCount(reviewsAvg, reviewsRng);
  const reviews = [];

  for (let i = 0; i < reviewsCount; i++) {
    faker.seed(Math.floor(reviewsRng() * 1e9));
    reviews.push({
      author: faker.person.fullName(),
      rating: Math.floor(reviewsRng() * 5) + 1,
      text: (() => {
        const s = faker.lorem.words(Math.floor(reviewsRng() * 8) + 6);
        return s.charAt(0).toUpperCase() + s.slice(1) + ".";
      })(),
    });
  }

  return {
    index,
    title,
    actors: actors.join(", "),
    year,
    genre,
    likes,
    reviews,
    trailerConfig,
  };
}

app.get("/api/movies", (req, res) => {
  const region = req.query.region || "en_US";
  const seed = req.query.seed || "123456789012345";
  const likes = req.query.likes !== undefined ? req.query.likes : 0;
  const reviews = req.query.reviews !== undefined ? req.query.reviews : 0;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const pageSize = Math.max(
    1,
    Math.min(50, parseInt(req.query.pageSize, 10) || 10),
  );

  const startIndex = (page - 1) * pageSize + 1;
  const movies = [];

  for (let i = 0; i < pageSize; i++) {
    movies.push(generateMovie(startIndex + i, region, seed, likes, reviews));
  }

  res.json({
    page,
    pageSize,
    movies,
  });
});

app.listen(PORT, () => {
  console.log(`🎬 Сервер кинотеатра запущен на http://localhost:${PORT}`);
});
