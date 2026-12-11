import { BaseComponent } from './BaseComponent';

/**
 * Generic ARIA table. Cells are resolved by column *header text*, so tests never
 * depend on column order.
 */
export class DataTable extends BaseComponent {
  readonly bodyRows = this.root.getByRole('rowgroup').last().getByRole('row');

  row(text: string | RegExp) {
    return this.bodyRows.filter({ hasText: text });
  }

  async cell(rowText: string | RegExp, column: string) {
    // textContent, not innerText: CSS text-transform would upper-case innerText.
    const headers = (await this.root.getByRole('columnheader').allTextContents()).map((h) =>
      h.trim(),
    );
    const index = headers.indexOf(column);
    if (index === -1)
      throw new Error(`Column "${column}" not found. Columns: ${headers.join(', ')}`);
    return this.row(rowText).getByRole('cell').nth(index);
  }
}
