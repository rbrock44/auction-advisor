# Auction Advisor

> This project helps assist with an in-person silent auction <br/>
> [Live - Auction Advisor](https://auction-advisor.ryan-brock.com/) <br/>

---

## Table of Contents

- [What's My Purpose?](#whats-my-purpose)
- [How to Use](#how-to-use)
- [Technologies](#technologies)
- [Getting Started (Local Setup)](#getting-started-local-setup)
  - [Run Locally](#run-locally)
  - [Test](#test)
  - [GitHub Actions](#github-actions)
  - [Build](#build)
  - [Deploy](#deploy)
- [How to Contribute](#how-to-contribute)

---

## What's My Purpose?

This wesbite was created after I watched my Aunt keep track of an in-person silent auction on paper/excel.

---

## How to Use

### Settings

Settings - Description

- Title - The title of the Auction (Ex. Oakhill 132nd Silent Auction) <br/>
- Can Edit - Can the data be edited after entered? <br/>
- Color - Choose the color scheme for the application *this is the only setting that applies on selection <br/>

<br/>

Buttons - Description

- Apply - Applies the currectly selected settings (except for color)<br/>
- Reset Everything - Resets the scores and the settings<br/>
- Export to Excel
  - By Purchaser - Exports the data by purchaser<br/>
  - By Products - Exports the data by products<br/>
  - Totals By Person - Exports the data by totals per person to see what people owe<br/>

### People

- Add Person
  - To add a Person, a first name, last name and email is required
- View People

### Products

- Add Product
  - To add a Product, a name and description is required
- View Products

### Purchases

- Add Person
  - To add a Person, a first name, last name and email is required
- Add Products
  - To add a Product, a name and description is required    
- Add Purchase
  - To add a Purchase, a product, a person (purchaser) and amount is required
- View Purchases

### Donations 

- Add Person
  - To add a Person, a first name, last name and email is required
- Add Products
  - To add a Product, a name and description is required    
- Add Donation
  - To add a Purchase, a product, a person (donated by), a person (to credit the donation to), an estimated value and minimum sale amount is required
- View Donations

---

## Technologies

- Framework: `Angular 22`
- Language: `TypeScript 6`
- UI: `Angular Material 22`
- Testing: `Karma 6`
- Runtime: `Node 24`
- Deployment: `GitHub Pages`

---

## Getting Started (Local Setup)

- Install [Node](https://nodejs.org/en) 24 (pinned in `.nvmrc`)
- Clone the [repo](https://github.com/rbrock44/auction-advisor)

### Run Locally

```
npm install
npm start
```

Opens at `http://localhost:4200`.

### Test

```
npm test
```

Unit tests run with Karma.

### GitHub Actions

- `deploy.yml`
    - Trigger: push to `master`
    - Steps: installs dependencies, runs unit tests (`ng test --watch=false --browsers=ChromeHeadless`), builds with `npm run deploy`, adds the `CNAME`, publishes `dist/auction-advisor` to GitHub Pages

### Build

```
npm run build
```

Output goes to `dist/auction-advisor/`.

### Deploy

Pushing to `master` deploys through GitHub Actions.

---

## How to Contribute

Found a typo or a small, obvious fix? Open a PR directly.
Want to change behavior or add something bigger? Open an issue first so we can talk it through before you put in the work.
