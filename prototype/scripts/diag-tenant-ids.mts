import { payloadInstance } from '../src/lib/payload';

const p = await payloadInstance();

const t = await p.find({ collection: 'tenants', limit: 10 });
console.log('TENANT ROWS:');
for (const d of t.docs) {
  console.log('  id =', JSON.stringify(d.id), '| typeof =', typeof (d as any).id, '| name =', d.name);
}

const u = await p.find({ collection: 'users', limit: 10, depth: 0 });
console.log('USERS:');
for (const d of u.docs) {
  const x = d as any;
  console.log(
    '  email =', x.email,
    '| role =', x.role,
    '| tenant =', JSON.stringify(x.tenant),
    '| typeof tenant =', typeof x.tenant,
  );
}

process.exit(0);
