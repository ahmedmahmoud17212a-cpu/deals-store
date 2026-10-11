import type { PGlite, Transaction } from '@electric-sql/pglite';
import type postgres from 'postgres';
type Fragment = { fragment: true; text: string; values: unknown[] };
export function pgliteSql(executor: PGlite | Transaction): postgres.Sql {
  const sql = (
    strings: TemplateStringsArray | Record<string, unknown>[],
    ...values: unknown[]
  ): unknown => {
    if (!('raw' in strings)) {
      const columns = values as string[],
        parameters: unknown[] = [];
      const rows = strings.map(
        (row) =>
          '(' +
          columns
            .map((column) => {
              parameters.push(row[column]);
              return '$' + parameters.length;
            })
            .join(',') +
          ')',
      );
      return {
        fragment: true,
        text: '(' + columns.map((c) => '"' + c + '"').join(',') + ') VALUES ' + rows.join(','),
        values: parameters,
      } satisfies Fragment;
    }
    let query = strings[0];
    const parameters: unknown[] = [];
    values.forEach((value, index) => {
      if (value && typeof value === 'object' && 'fragment' in value) {
        const item = value as Fragment,
          offset = parameters.length;
        query += item.text.replace(/\$(\d+)/g, (_match, n) => '$' + (offset + Number(n)));
        parameters.push(...item.values);
      } else {
        parameters.push(value);
        query += '$' + parameters.length;
      }
      query += strings[index + 1];
    });
    return executor.query(query, parameters).then((result) => result.rows);
  };
  return Object.assign(sql, {
    json: (value: unknown) => JSON.stringify(value),
    array: (value: string[]) =>
      '{' +
      value.map((v) => '"' + v.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"').join(',') +
      '}',
    begin: async (callback: (tx: postgres.TransactionSql) => unknown) => {
      if (!('transaction' in executor))
        throw new Error('Nested transactions are unsupported in this test adapter.');
      return executor.transaction((tx) =>
        Promise.resolve(callback(pgliteSql(tx) as unknown as postgres.TransactionSql)),
      );
    },
    end: async () => {},
  }) as unknown as postgres.Sql;
}
