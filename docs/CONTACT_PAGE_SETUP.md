# Contact Page Configuration

The public Contact page is available at /contact. Visitors can submit their name, email address, subject, and message without creating an account or signing in. The Contact page is independent of the authentication and signup flows.

## Separate website and delivery endpoints

The Contact page uses two different Email Sender URLs for two different purposes:

| Purpose | URL |
| --- | --- |
| Open the Email Sender website when a visitor taps its logo or brand link | https://email-sender-wy5o.onrender.com |
| Submit Contact form messages and ping the mail receiver | https://email-sender-vercel-receiver-ia14.vercel.app |

The Render URL is only the destination of the visible brand links. The Vercel URL is the serverless API receiver; it does not host the Email Sender website/dashboard.

## Email delivery

The frontend API configuration is maintained in:

~~~text
frontend/src/config/contact.js
~~~

The Contact form posts to the Vercel receiver at `/api/v1/mail/send` and checks its `/api/v1/mail/ping` endpoint. The browser API key can optionally be overridden at build time with `VITE_EMAIL_SENDER_KEY`. The receiver must be configured to deliver submissions to the Sync support inbox. The visitor's email address is used as the reply-to/contact address; the browser does not select an arbitrary recipient.

> [!IMPORTANT]
> Any credential included in frontend code is public and can be inspected by visitors. Use only a key explicitly intended for public form submissions. Apply provider-side origin restrictions, quotas, and rate limits where supported. Never place account passwords, private API secrets, or `MAIL_RELAY_SECRET` in frontend code.

## Reliability and abuse protection

The form keeps pending submissions in a local outbox and retries temporary network failures. This improves resilience, but it does not replace server-side validation, rate limiting, or spam prevention.

Signup OTP delivery is a separate server-to-server workflow. The Node backend calls the Python mail relay using `PYTHON_SERVICE_URL` and `MAIL_RELAY_SECRET`. Keep the relay secret on the server only.

## Content Security Policy

The browser sends Contact form requests directly to the Vercel API. The Sync Node backend's Content Security Policy must therefore allow the Vercel origin in `connect-src`.

The application default and the example Render environment value are:

~~~text
https://email-sender-vercel-receiver-ia14.vercel.app
~~~

If the Vercel receiver URL changes:

1. Set `EMAIL_SENDER_URL` in the Sync Render environment to the new Vercel receiver origin.
2. Update `EMAIL_SENDER_BASE` in `frontend/src/config/contact.js` to the same Vercel origin.
3. Keep `EMAIL_SENDER_WEBSITE_URL` pointed at the Render website so the Contact page's Email Sender logo and brand links continue opening the website.
4. Deploy the updated Sync application.
5. Confirm that the Sync website's origin is permitted by the Vercel receiver's public form configuration.

Also check the Vercel receiver logs and mail-relay delivery configuration. A successful browser request does not necessarily mean the destination inbox accepted or delivered the message.
