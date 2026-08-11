const { sendDueCampaigns } = require('./emailService');

const startEmailScheduler = () => {
  const run = () => sendDueCampaigns().catch((error) => console.error(`Email scheduler error: ${error.message}`));
  run();
  setInterval(run, 60 * 1000);
};

module.exports = { startEmailScheduler };
