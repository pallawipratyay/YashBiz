const mongoose = require('mongoose');
require('dotenv').config();

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  const collections = ['users', 'employees', 'sessions', 'loginrecords', 'loginlogs', 'loginhistories', 'notifications', 'auditlogs', 'systemsettings'];

  for (const c of collections) {
    try {
      await mongoose.connection.db.collection(c).deleteMany({});
      console.log(`Cleared collection: ${c}`);
    } catch (e) {
      console.log(`Skip: ${c} (${e.message})`);
    }
  }

  await mongoose.disconnect();
  console.log('Done - database clean. Restart backend to refresh models cache');
};

run().catch(e => { console.error(e); process.exit(1); });
