# StockFlow - Low Stock Alerts API

**Case study document:** Anyone can access it here → *[[Link](https://docs.google.com/document/d/14avv-z_PRCfnATUlF5yDn7TUW3HH8wncCd6NN3u4KWs/edit?tab=t.0#heading=h.9h53eyd72cgz)]*

A simple backend service that exposes one endpoint to fetch low stock alerts. Built as a backend assessment.

## Tech Stack

* Node.js + Express
* TypeScript
* PostgreSQL (`pg`, raw SQL)
* Zod (validation)

## Architecture

* Validation: Zod
* Controller: Express handler
* Service: Single SQL query using CTE

## Endpoint

```
GET /api/companies/:id/alerts/low-stock
```

Returns products with low stock based on recent sales.

## Notes

* Handles zero sales (returns null for stockout)
* Prevents negative stock (`GREATEST(0, stock)`)
* Selects cheapest supplier using `DISTINCT ON`
* Excludes bundles (`is_bundle = false`)

## Setup

### Requirements

* Node.js (v18+)
* PostgreSQL

### Database

```bash
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/stockflow
```

```sql
CREATE DATABASE stockflow;
```

### Install & Run

```bash
npm install
npm run dev
```

### Test

```bash
curl http://localhost:3000/api/companies/1/alerts/low-stock
```

## Build

```bash
npm run build
npm start
```
