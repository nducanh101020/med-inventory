import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  InventoryDataTable,
  type InventoryColumnDef,
} from '@/components/shared/inventory-data-table';
import { PermissionDeniedCard } from '@/components/shared/permission-denied-card';

interface RowItem {
  id: string;
  name: string;
}

const sampleColumns: InventoryColumnDef<RowItem>[] = [
  { accessorKey: 'id', header: 'Mã' },
  { accessorKey: 'name', header: 'Tên vật tư' },
];

function StatefulTableHarness({ items }: { items: RowItem[] }) {
  const [search, setSearch] = useState('');
  return (
    <InventoryDataTable
      data={items}
      columns={sampleColumns}
      getRowId={(row) => row.id}
      searchValue={search}
      onSearchChange={setSearch}
      pageSizeOptions={[10, 20]}
    />
  );
}

describe('Shared PermissionDeniedCard & InventoryDataTable', () => {
  it('displays spreadsheetId and triggers retry on PermissionDeniedCard', async () => {
    const onRetry = vi.fn();
    const user = userEvent.setup();

    render(
      <PermissionDeniedCard
        screenTitle="Quản Lý Thầu & Tiếp Liệu"
        spreadsheetId="sheet-tenders-xyz"
        message="Caller lacks Viewer access"
        isRetrying={false}
        onRetry={onRetry}
      />,
    );

    expect(screen.getByText(/sheet-tenders-xyz/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /kiểm tra lại quyền/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('filters rows via accent-insensitive search and paginates client-side in InventoryDataTable', async () => {
    const data: RowItem[] = Array.from({ length: 12 }, (_, idx) => ({
      id: `M-${idx + 1}`,
      name: idx === 11 ? 'Ống nội khí quản đặc biệt' : `Vật tư số ${idx + 1}`,
    }));

    const user = userEvent.setup();
    render(<StatefulTableHarness items={data} />);

    expect(screen.getByText('Trang 1 / 2')).toBeInTheDocument();
    expect(screen.queryByText('Ống nội khí quản đặc biệt')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /trang sau/i }));
    await waitFor(() => {
      expect(screen.getByText('Ống nội khí quản đặc biệt')).toBeInTheDocument();
    });

    await user.type(screen.getByRole('textbox'), 'ong noi khi quan');
    await waitFor(() => {
      expect(screen.getByText('Hiển thị 1 kết quả')).toBeInTheDocument();
    });
    expect(screen.getByText('Ống nội khí quản đặc biệt')).toBeInTheDocument();
  });
});
