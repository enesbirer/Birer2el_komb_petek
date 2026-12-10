# Birer2.el — Product and Admin Management

A small catalogue and administration application for managing second-hand products across heating and home-appliance categories.

## Features

- Product catalogue backed by SQLite
- Category-based product filtering
- Product details and image uploads
- Admin-only management workflows
- Session endpoints for login, logout and session state
- Login-attempt tracking and temporary lockout logic
- Toast notifications and confirmation dialogs

## Data model

The documented SQLite schema includes users, products and login-attempt records. Product records include title, slug, description, price, category, image path and category-specific attributes.

## Local setup

```bash
npm install
npm run migrate
npm run seed
npm start
```

The application documentation uses port `8000` and serves the frontend and API from the same origin. Check the current scripts and configuration before running it.

## Security notes

- No administrator username or password is published in this README.
- Treat credentials from older documentation or development seeds as compromised if they were real or reused; rotate them before use.
- Use a unique administrator password and review authentication/session settings before deployment.
- Do not commit local databases, uploaded private files or secrets.

## Project status

A local-business product-management prototype. Review the migration scripts and configuration for the exact environment requirements before deploying.
