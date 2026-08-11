const callWhatsAppApi = async (phone, message) => {
  const { WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_ACCESS_TOKEN } = process.env;
  if (!WHATSAPP_PHONE_NUMBER_ID || !WHATSAPP_ACCESS_TOKEN) {
    throw new Error('WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN must be configured');
  }

  const version = process.env.WHATSAPP_API_VERSION || 'v22.0';
  const response = await fetch(`https://graph.facebook.com/${version}/${WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: phone,
      type: 'text',
      text: { preview_url: false, body: message },
    }),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload?.error?.message || 'WhatsApp provider request failed');
  return payload.messages?.[0]?.id;
};

module.exports = { callWhatsAppApi };
