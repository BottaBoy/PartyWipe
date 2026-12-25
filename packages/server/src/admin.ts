// Crée le compte administrateur (ou lui refait un lien). Usage : npm run admin -- <pseudo>
// Aucun mot de passe ici : la commande affiche un lien à usage unique, valable 7 jours, pour le choisir soi-même.
import { makeLink } from './auth';
import { loadConfig } from './config';
import { Store, openDb } from './db';
const name = process.argv[2]; if (!name) throw new Error('Pseudo manquant.');
const conf = loadConfig(), s = new Store(openDb(conf.data)); let u = s.byName(name);
if (!u) { u = s.create(name, null, 'admin'); console.log(`Compte administrateur « ${name} » créé.`); } else if (u.role !== 'admin') throw new Error(`« ${u.name} » existe déjà et n’est pas administrateur.`);
console.log(`${conf.url}/lien/${makeLink(s.db, u.id)}`); s.db.close();
