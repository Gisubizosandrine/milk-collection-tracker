This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel


MILK COLLECTION CENTRE TRACKER (DairyTrack)
CODE REVIEW REPORT

Student Name: Gisubizo Sandrine
Registration Number: 223020183
Department: Business and Information Technology
School: School of Business
Project: Milk Collection Centre Tracker
File Reviewed: backend/dairy/views.py

1. Introduction
The purpose of this code review was to check the Django views used in the DairyTrack application and identify areas that can be improved.
2. Code Review Checklist
No.	Item checked	Result
1	GET endpoint for farmers	Passed
2	POST endpoint for farmers	Passed
3	GET endpoint for collections	Passed
4	POST endpoint for collections	Passed
5	Updating and deleting records	Passed
6	Validation of milk litres	Passed
7	Handling missing records (404)	Passed
8	Top 10 suppliers analytics	Passed
3. Two Suggested Improvements
Improvement 1: Remove duplicate validation
The collection creation view checks the milk quantity even though the serializer already performs this validation. Removing the duplicate check will make the code shorter and easier to maintain.
Improvement 2: Make the payment rate configurable
The payment rate is currently written directly as 500 RWF per litre in the serializer. Storing it in a configurable setting will make it easier to change the rate when necessary.
4. Conclusion
The review found that the main Django views provide the required operations for managing farmers and milk collections. The two suggested improvements will make the application easier to maintain and update.
Code review status: Completed.



The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.
Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
DairyTrack - Milk Collection Centre Tracker

