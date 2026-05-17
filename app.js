import express from 'express';
import { PrismaClient } from '@prisma/client';

const app = express();
const prisma = new PrismaClient();

const PORT = 3000;

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

app.set('view engine', 'ejs');

const CATEGORY_LABELS = {
  sale: '📦 Продаж',
  service: '🔧 Послуги',
  job: '💼 Робота',
  other: '📌 Інше'
};

// Main page
app.get('/', async (req, res, next) => {
  try {
    const {
      search = '',
      sort = 'newest',
      page = '1'
    } = req.query;

    const currentPage = Number(page);
    const perPage = 10;

    const where = {};

    if (search.trim()) {
      where.title = {
        contains: search
      };
    }

    const orderBy = {
      createdAt: sort === 'oldest' ? 'asc' : 'desc'
    };

    const total = await prisma.announcement.count({
      where
    });

    const totalPages = Math.ceil(total / perPage);

    const announcements = await prisma.announcement.findMany({
      where,
      orderBy,
      skip: (currentPage - 1) * perPage,
      take: perPage
    });

    res.render('index', {
      announcements,
      search,
      sort,
      currentPage,
      totalPages,
      categoryLabels: CATEGORY_LABELS
    });

  } catch (error) {
    next(error);
  }
});

// Create form
app.get('/announcements', (req, res) => {
  res.render('new', {
    errors: {},
    data: {}
  });
});

// Ogoloshennja creation 
app.post('/announcements', async (req, res, next) => {
  try {
    const {
      title,
      description,
      price,
      category,
      contactInfo
    } = req.body;

    const errors = {};

    if (!title || title.trim().length < 5) {
      errors.title = 'Назва має бути не менше 5 символів';
    }

    if (!description || description.trim().length < 10) {
      errors.description = 'Опис має бути не менше 10 символів';
    }

    const validCategories = [
      'sale',
      'service',
      'job',
      'other'
    ];

    if (!validCategories.includes(category)) {
      errors.category = 'Оберіть категорію';
    }

    if (!price || isNaN(price) || Number(price) <= 0) {
      errors.price = 'Ціна має бути додатним числом';
    }

    if (!contactInfo || contactInfo.trim().length < 5) {
      errors.contactInfo =
        'Контактна інформація має бути не менше 5 символів';
    }

    if (Object.keys(errors).length > 0) {
      return res.render('new', {
        errors,
        data: req.body
      });
    }

    const announcement = await prisma.announcement.create({
      data: {
        title: title.trim(),
        description: description.trim(),
        category,
        contactInfo: contactInfo.trim(),
        price: Number(price)
      }
    });

    res.redirect(`/announcements/${announcement.id}`);

  } catch (error) {
    next(error);
  }
});

// Ogoloshennja view
app.get('/announcements/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    const announcement = await prisma.announcement.findUnique({
      where: { id }
    });

    if (!announcement) {
      return res.status(404).render('404', {
        message: 'Оголошення не знайдено'
      });
    }

    res.render('announcement', {
      announcement,
      categoryLabels: CATEGORY_LABELS
    });

  } catch (error) {
    next(error);
  }
});

// Deletion
app.delete('/announcements/:id', async (req, res, next) => {
  try {
    await prisma.announcement.delete({
      where: {
        id: Number(req.params.id)
      }
    });

    res.status(204).end();

  } catch (error) {
    next(error);
  }
});

// 404
app.use((req, res) => {
  res.status(404).render('404', {
    message: 'Сторінку не знайдено'
  });
});

// 500
app.use((err, req, res, next) => {
  console.error(err);

  res.status(500).render('error');
});

app.listen(PORT, () => {
  console.log(`Server: http://localhost:${PORT}`);
});