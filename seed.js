// Fix DNS resolution for MongoDB Atlas SRV records
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

require('dotenv').config({ path: __dirname + '/backend/.env' });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Plan = require('./backend/models/Plan');
const User = require('./backend/models/User');
const Trainer = require('./backend/models/Trainer');

const plans = [
  { id: 'basic', name: 'Basic', price: 999, durationDays: 30, features: ['Gym access', 'Locker'] },
  { id: 'pro', name: 'Pro', price: 1799, durationDays: 30, features: ['Gym access', 'Locker', '1 PT session/wk'] },
  { id: 'elite', name: 'Elite', price: 2999, durationDays: 30, features: ['Unlimited PT', 'Sauna', 'Priority locker'] },
  { id: 'annual', name: 'Annual', price: 9999, durationDays: 365, features: ['All Elite features', '12 months', 'Free merchandise'] }
];

const trainers = [
  {
    name: 'Rajesh Kumar',
    specialization: 'Strength & Conditioning',
    feePerSession: 500,
    phone: '+918122138834',
    bio: 'Certified strength coach with 8 years of experience in powerlifting and athletic conditioning.',
    photoUrl: ''
  },
  {
    name: 'Priya Sharma',
    specialization: 'Yoga & Flexibility',
    feePerSession: 400,
    phone: '+918122138834',
    bio: 'International yoga instructor specializing in flexibility training and injury rehabilitation.',
    photoUrl: ''
  }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Seed Plans
    for (const plan of plans) {
      await Plan.findOneAndUpdate({ id: plan.id }, plan, { upsert: true, new: true });
    }
    console.log('✅ Plans seeded');

    // Seed Trainers
    for (const trainer of trainers) {
      await Trainer.findOneAndUpdate({ name: trainer.name }, trainer, { upsert: true, new: true });
    }
    console.log('✅ Trainers seeded');

    // Seed Admin user
    const adminEmail = 'admin@ironforge.com';
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      const hash = await bcrypt.hash('admin123', 12);
      await User.create({
        name: 'IronForge Admin',
        mobile: '8122138834',
        email: adminEmail,
        passwordHash: hash,
        role: 'admin',
        membershipStatus: 'active',
        plan: 'elite'
      });
      console.log('✅ Admin user created (admin@ironforge.com / admin123)');
    } else {
      console.log('ℹ️  Admin user already exists');
    }

    console.log('\n🔥 Seed complete!');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
}

seed();
