import { google } from 'googleapis';
import { requireEnv, getEnv } from './env.js';
import logger from './logger.js';

let authClient = null;

export function initGoogle() {
  if (authClient) return authClient;
  const clientId = requireEnv('GOOGLE_CLIENT_ID');
  const clientSecret = requireEnv('GOOGLE_CLIENT_SECRET');
  const refreshToken = requireEnv('GOOGLE_REFRESH_TOKEN');

  authClient = new google.auth.OAuth2(clientId, clientSecret);
  authClient.setCredentials({ refresh_token: refreshToken });
  logger.info('Google OAuth client initialized');
  return authClient;
}

export async function refreshAccessToken() {
  const auth = initGoogle();
  const { credentials } = await auth.refreshAccessToken();
  logger.info('Google access token refreshed');
  return credentials;
}

export async function listCalendarEvents(maxResults = 3) {
  const auth = initGoogle();
  const calendar = google.calendar({ version: 'v3', auth });
  const calendarId = getEnv('GOOGLE_CALENDAR_ID', 'charles@hubautomation.io');
  const res = await calendar.events.list({
    calendarId,
    timeMin: new Date().toISOString(),
    maxResults,
    singleEvents: true,
    orderBy: 'startTime'
  });
  return res.data.items || [];
}

export async function createCalendarEvent({ summary, description, startDateTime, endDateTime, timeZone }) {
  const auth = initGoogle();
  const calendar = google.calendar({ version: 'v3', auth });
  const calendarId = getEnv('GOOGLE_CALENDAR_ID', 'charles@hubautomation.io');

  const event = {
    summary,
    description,
    start: { dateTime: startDateTime, timeZone },
    end: { dateTime: endDateTime, timeZone },
    conferenceData: {
      createRequest: {
        requestId: `webinar-${Date.now()}`,
        conferenceSolutionKey: { type: 'hangoutsMeet' }
      }
    }
  };

  const res = await calendar.events.insert({
    calendarId,
    resource: event,
    conferenceDataVersion: 1
  });

  const meetLink = res.data.conferenceData?.entryPoints?.find(
    ep => ep.entryPointType === 'video'
  )?.uri || '';

  logger.info(`Calendar event created: ${res.data.id} | Meet: ${meetLink}`);

  return {
    eventId: res.data.id,
    meetLink,
    htmlLink: res.data.htmlLink,
    event: res.data
  };
}

export async function sendEmail({ to, subject, body }) {
  const auth = initGoogle();
  const gmail = google.gmail({ version: 'v1', auth });

  const raw = Buffer.from(
    `To: ${to}\r\n` +
    `Subject: ${subject}\r\n` +
    `Content-Type: text/plain; charset=utf-8\r\n\r\n` +
    body
  ).toString('base64url');

  const res = await gmail.users.messages.send({
    userId: 'me',
    requestBody: { raw }
  });

  logger.info(`Email sent to ${to}: ${subject}`);
  return res.data;
}
