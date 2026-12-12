// Local RLS/RPC verification using PGlite, an in-process PostgreSQL build.
//
// This does not replace testing against a real Supabase project, but it does
// exercise the migrations, triggers, security-definer functions, and policies
// with the same SQL that ships to production.
//
// Run with: npm run test:sql

import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';

const migration = (name) =>
  readFile(new URL(`../migrations/${name}`, import.meta.url), 'utf8');

const db = new PGlite();
let failures = 0;

function check(label, condition, detail = '') {
  if (condition) {
    console.log(`PASS ${label}`);
  } else {
    failures += 1;
    console.error(`FAIL ${label}${detail ? ` :: ${detail}` : ''}`);
  }
}

async function as(userId, fn) {
  await db.exec(`select set_config('request.jwt.claim.sub', '${userId}', false)`);
  await db.exec('set role authenticated');
  try {
    return await fn();
  } finally {
    await db.exec('reset role');
  }
}

async function expectError(label, fn, fragment) {
  try {
    await fn();
    check(label, false, 'expected an error');
  } catch (error) {
    check(label, String(error.message).includes(fragment), error.message);
  }
}

const bootstrap = `
  create role anon nologin;
  create role authenticated nologin;
  create schema if not exists auth;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    raw_user_meta_data jsonb default '{}'::jsonb,
    created_at timestamptz not null default now()
  );
  create or replace function auth.uid()
  returns uuid
  language sql
  stable
  as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
  $$;
`;

const BIM = '11111111-1111-4111-8111-111111111111';
const VIA = '22222222-2222-4222-8222-222222222222';
const OUTSIDER = '33333333-3333-4333-8333-333333333333';

try {
  await db.exec(bootstrap);
  for (const file of [
    '20261212000100_schema.sql',
    '20261212000200_functions.sql',
    '20261212000300_rls.sql',
  ]) {
    await db.exec(await migration(file));
  }

  await db.query(
    `insert into auth.users (id, email, raw_user_meta_data)
     values ($1, 'bim@example.com', '{"display_name":"Bim"}'::jsonb)`,
    [BIM],
  );

  const profile = await db.query(
    'select display_name from public.profiles where id = $1',
    [BIM],
  );
  check('bootstrap profile created from metadata', profile.rows[0]?.display_name === 'Bim');

  const space = await as(BIM, async () => {
    const result = await db.query("select * from public.create_shared_space('Bim & Via')");
    return result.rows[0];
  });
  check('space creation returns owner space', Boolean(space?.id), JSON.stringify(space));
  const spaceId = space?.id;

  const category = await as(BIM, async () => {
    const result = await db.query(
      "select id, type from public.categories where space_id = $1 and type = 'expense' order by name limit 1",
      [spaceId],
    );
    return result.rows[0];
  });
  check('default categories seeded', Boolean(category?.id));

  const embeds = await db.query(`
    select conname, confrelid::regclass::text as target
    from pg_constraint
    where conname in (
      'transactions_user_id_fkey',
      'transactions_category_id_fkey',
      'shared_members_user_id_fkey'
    )
    order by conname
  `);
  const embedTargets = Object.fromEntries(
    embeds.rows.map((row) => [row.conname, row.target]),
  );
  check(
    'transaction and member owners join to profiles for PostgREST embeds',
    embedTargets.transactions_user_id_fkey === 'profiles' &&
      embedTargets.shared_members_user_id_fkey === 'profiles',
    JSON.stringify(embedTargets),
  );

  const invite = await as(BIM, async () => {
    const result = await db.query(
      "select * from public.create_invitation($1, 'via@example.com', 72)",
      [spaceId],
    );
    return result.rows[0];
  });
  check('owner can create invitation', /^[a-f0-9]{64}$/.test(invite?.token ?? ''));

  await db.query(
    `insert into auth.users (id, email, raw_user_meta_data)
     values ($1, 'via@example.com', '{"display_name":"Via"}'::jsonb)`,
    [VIA],
  );

  const accepted = await as(VIA, async () => {
    const result = await db.query('select public.accept_invitation($1) as space_id', [
      invite.token,
    ]);
    return result.rows[0]?.space_id;
  });
  check('invitation accepted by matching email', accepted === spaceId);

  const memberCount = await db.query(
    'select count(*)::int as count from public.shared_members where space_id = $1',
    [spaceId],
  );
  check('space has exactly two members', memberCount.rows[0]?.count === 2);

  await expectError(
    'invitation cannot be reused',
    () => as(VIA, () => db.query('select public.accept_invitation($1)', [invite.token])),
    'invalid, expired, or already used',
  );

  const transaction = await as(BIM, async () => {
    const result = await db.query(
      `insert into public.transactions (space_id, description, amount, type, category_id, date)
       values ($1, 'Coffee with Via', 50000, 'expense', $2, '2026-05-10')
       returning *`,
      [spaceId, category.id],
    );
    return result.rows[0];
  });
  check('owner inserts a transaction with user_id defaulted', transaction?.user_id === BIM);

  const viaView = await as(VIA, async () => {
    const result = await db.query('select * from public.transactions where space_id = $1', [
      spaceId,
    ]);
    return result.rows;
  });
  check('partner can read shared transactions', viaView.length === 1);

  const viaUpdate = await as(VIA, async () => {
    const result = await db.query(
      "update public.transactions set description = 'hacked' where id = $1 returning id",
      [transaction.id],
    );
    return result.rows;
  });
  check('partner cannot update another owner row', viaUpdate.length === 0);

  const viaDelete = await as(VIA, async () => {
    const result = await db.query(
      'delete from public.transactions where id = $1 returning id',
      [transaction.id],
    );
    return result.rows;
  });
  check('partner cannot delete another owner row', viaDelete.length === 0);

  await expectError(
    'transaction ownership cannot be spoofed',
    () =>
      as(VIA, () =>
        db.query(
          `insert into public.transactions (space_id, user_id, description, amount, type, category_id, date)
           values ($1, $2, 'Spoofed', 10000, 'expense', $3, '2026-05-10')`,
          [spaceId, BIM, category.id],
        ),
      ),
    'own name',
  );

  await expectError(
    'category type must match transaction type',
    () =>
      as(VIA, () =>
        db.query(
          `insert into public.transactions (space_id, description, amount, type, category_id, date)
           values ($1, 'Wrong type', 10000, 'income', $2, '2026-05-10')`,
          [spaceId, category.id],
        ),
      ),
    'match the transaction type',
  );

  const invitationVisibility = await as(VIA, async () => {
    const result = await db.query('select count(*)::int as count from public.invitations');
    return result.rows[0]?.count;
  });
  check('member cannot read invitations', invitationVisibility === 0);

  await expectError(
    'membership cannot be inserted directly',
    () =>
      as(VIA, () =>
        db.query('insert into public.shared_members (space_id, user_id) values ($1, $1)', [
          spaceId,
        ]),
      ),
    'permission denied',
  );

  const viaRename = await as(VIA, async () => {
    const result = await db.query(
      "update public.shared_spaces set name = 'Mine' where id = $1 returning name",
      [spaceId],
    );
    return result.rows;
  });
  check('partner cannot rename the space', viaRename.length === 0);

  const renamed = await as(BIM, async () => {
    const result = await db.query(
      "update public.shared_spaces set name = 'Bim and Via' where id = $1 returning name",
      [spaceId],
    );
    return result.rows[0]?.name;
  });
  check('owner can rename the space', renamed === 'Bim and Via');

  const outsiderCount = await (async () => {
    await db.exec(
      `select set_config('request.jwt.claim.sub', '${OUTSIDER}', false)`,
    );
    await db.exec('set role authenticated');
    try {
      const result = await db.query('select count(*)::int as count from public.shared_spaces');
      return result.rows[0]?.count;
    } finally {
      await db.exec('reset role');
    }
  })();
  check('non-member cannot read the space', outsiderCount === 0);

  const removed = await as(BIM, async () => {
    const result = await db.query(
      "delete from public.shared_members where space_id = $1 and user_id = $2 and role = 'member' returning id",
      [spaceId, VIA],
    );
    return result.rows;
  });
  check('owner can remove the other member', removed.length === 1);

  const afterRemoval = await as(VIA, async () => {
    const result = await db.query('select count(*)::int as count from public.transactions');
    return result.rows[0]?.count;
  });
  check('removed member loses read access', afterRemoval === 0);

  console.log(
    failures === 0 ? '\nALL SQL/RLS CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`,
  );
  if (failures > 0) process.exitCode = 1;
} catch (error) {
  console.error('ABORTED', error);
  process.exitCode = 1;
} finally {
  await db.close();
}
