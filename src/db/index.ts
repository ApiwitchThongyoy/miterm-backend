import Database from 'better-sqlite3';

async function intializeDatabase() {
    const optionn ={verbose: console.log};
    const db = new Database('app.db',optionn);

    return db;
}

const db = await intializeDatabase();

export default db 