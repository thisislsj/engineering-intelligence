if (!process.env.TEST_DATABASE_URL) {
  throw new Error(
    "TEST_DATABASE_URL must point to a disposable PostgreSQL server with CREATE DATABASE permission",
  );
}
