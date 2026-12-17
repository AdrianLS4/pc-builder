import React, { useMemo, useState } from 'react';
import {
  ColumnDef,
  SortingState,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Minus,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { ADMIN_CATEGORY_OPTIONS, AdminArticleRecord } from './articleFormSchema';

interface ArticlesDataTableProps {
  articles: AdminArticleRecord[];
  isLoading: boolean;
  updatingStockId: string | null;
  onEdit: (article: AdminArticleRecord) => void;
  onEditImage: (article: AdminArticleRecord) => void;
  onDelete: (article: AdminArticleRecord) => void;
  onAdjustStock: (article: AdminArticleRecord, delta: number) => void;
}

export const ArticlesDataTable: React.FC<ArticlesDataTableProps> = ({
  articles,
  isLoading,
  updatingStockId,
  onEdit,
  onEditImage,
  onDelete,
  onAdjustStock,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'IN_STOCK' | 'OUT_OF_STOCK'>('ALL');
  const [sorting, setSorting] = useState<SortingState>([{ id: 'name', desc: false }]);

  const filteredData = useMemo(() => {
    const query = search.trim().toLowerCase();
    return articles.filter((item) => {
      if (categoryFilter !== 'ALL' && item.specs.category !== categoryFilter) return false;
      if (stockFilter === 'IN_STOCK' && item.stock <= 0) return false;
      if (stockFilter === 'OUT_OF_STOCK' && item.stock > 0) return false;
      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        item.brand.toLowerCase().includes(query) ||
        item.sku.toLowerCase().includes(query)
      );
    });
  }, [articles, search, categoryFilter, stockFilter]);

  const columns = useMemo<ColumnDef<AdminArticleRecord>[]>(
    () => [
      {
        id: 'image',
        header: 'Foto',
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <button
              type="button"
              onClick={() => onEditImage(item)}
              title="Cambiar imagen"
              className="group relative h-10 w-10 rounded-lg border border-[#2e2e2e] bg-[#111] flex items-center justify-center overflow-hidden cursor-pointer hover:border-lime-300/50"
            >
              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain"
                />
              ) : (
                <ImageIcon size={14} className="text-[#555]" />
              )}
            </button>
          );
        },
      },
      {
        accessorKey: 'name',
        header: 'Artículo',
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="min-w-[180px]">
              <p className="font-medium text-[#fafafa] leading-snug">{item.name}</p>
              <span className="font-mono text-[10px] text-[#7f8a7d]">{item.sku}</span>
            </div>
          );
        },
      },
      {
        id: 'category',
        accessorFn: (row) => row.specs.category,
        header: 'Categoría',
        cell: ({ row }) => {
          const cat = row.original.specs.category;
          const label =
            cat === 'PERIPHERAL' && row.original.specs.peripheralCategory
              ? `PERIF · ${row.original.specs.peripheralCategory}`
              : cat;
          return (
            <span className="inline-flex rounded-full border border-lime-300/25 bg-lime-300/10 px-2.5 py-0.5 font-mono text-[10px] text-lime-200">
              {label}
            </span>
          );
        },
      },
      {
        accessorKey: 'brand',
        header: 'Marca',
        cell: ({ getValue }) => <span className="text-[#b4b4b4]">{String(getValue())}</span>,
      },
      {
        accessorKey: 'stock',
        header: 'Stock',
        cell: ({ row }) => {
          const item = row.original;
          const busy = updatingStockId === item.id;
          const badgeClass =
            item.stock === 0
              ? 'text-red-300 bg-red-500/10 border-red-500/25'
              : item.stock <= 3
                ? 'text-amber-300 bg-amber-500/10 border-amber-500/25'
                : 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25';

          return (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                disabled={busy || item.stock <= 0}
                onClick={() => onAdjustStock(item, -1)}
                aria-label={`Restar stock a ${item.name}`}
                className="flex h-6 w-6 items-center justify-center rounded-md border border-[#2e2e2e] bg-[#121212] text-[#b4b4b4] hover:border-[#444] hover:text-white disabled:opacity-35 cursor-pointer"
              >
                <Minus size={11} />
              </button>
              <span
                className={`min-w-[34px] text-center rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-semibold ${badgeClass}`}
              >
                {item.stock}
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => onAdjustStock(item, 1)}
                aria-label={`Sumar stock a ${item.name}`}
                className="flex h-6 w-6 items-center justify-center rounded-md border border-[#2e2e2e] bg-[#121212] text-[#b4b4b4] hover:border-[#444] hover:text-white disabled:opacity-35 cursor-pointer"
              >
                <Plus size={11} />
              </button>
            </div>
          );
        },
      },
      {
        accessorKey: 'priceUsd',
        header: 'Precio USD',
        cell: ({ getValue }) => (
          <span className="font-mono font-semibold text-[#fafafa]">
            ${Number(getValue()).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
          </span>
        ),
      },
      {
        id: 'actions',
        header: 'Acciones',
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => onEdit(item)}
                title="Editar artículo"
                className="inline-flex items-center gap-1 rounded-lg border border-[#333] bg-[#222] px-2.5 py-1.5 text-[11px] font-medium text-[#e5eee1] hover:border-lime-300/45 hover:text-lime-200 cursor-pointer"
              >
                <Pencil size={12} />
                <span className="hidden sm:inline">Editar</span>
              </button>
              <button
                type="button"
                onClick={() => onDelete(item)}
                title="Eliminar artículo"
                className="inline-flex items-center justify-center rounded-lg border border-red-500/25 bg-red-500/10 p-1.5 text-red-300 hover:bg-red-500/20 cursor-pointer"
                aria-label={`Eliminar ${item.name}`}
              >
                <Trash2 size={13} />
              </button>
            </div>
          );
        },
      },
    ],
    [onAdjustStock, onDelete, onEdit, onEditImage, updatingStockId],
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: { pageSize: 15 },
    },
  });

  return (
    <div className="space-y-4">
      {/* Barra de Filtros y Búsqueda */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#2a2a2a] bg-[#161616]/85 p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryFilter('ALL')}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                categoryFilter === 'ALL'
                  ? 'bg-[#c5e964] text-[#17200b] font-semibold'
                  : 'border border-[#2e2e2e] bg-[#121212] text-[#b4b4b4] hover:border-[#404040]'
              }`}
            >
              Todos ({articles.length})
            </button>
            {ADMIN_CATEGORY_OPTIONS.map((cat) => (
              <button
                key={cat.value}
                type="button"
                onClick={() => setCategoryFilter(cat.value)}
                className={`rounded-xl px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  categoryFilter === cat.value
                    ? 'bg-[#c5e964] text-[#17200b] font-semibold'
                    : 'border border-[#2e2e2e] bg-[#121212] text-[#b4b4b4] hover:border-[#404040]'
                }`}
              >
                {cat.value}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCategoryFilter('PERIPHERAL')}
              className={`rounded-xl px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                categoryFilter === 'PERIPHERAL'
                  ? 'bg-[#c5e964] text-[#17200b] font-semibold'
                  : 'border border-[#2e2e2e] bg-[#121212] text-[#b4b4b4] hover:border-[#404040]'
              }`}
            >
              PERIFÉRICOS
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value as 'ALL' | 'IN_STOCK' | 'OUT_OF_STOCK')}
              aria-label="Filtrar por stock"
              className="rounded-xl border border-[#2e2e2e] bg-[#121212] px-3 py-2 text-xs text-[#d4d4d4] focus:border-lime-300/60 focus:outline-none cursor-pointer"
            >
              <option value="ALL">Todo el stock</option>
              <option value="IN_STOCK">Con stock (&gt; 0)</option>
              <option value="OUT_OF_STOCK">Agotados (0)</option>
            </select>

            <label className="relative flex-1 sm:w-64">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar nombre, marca o SKU..."
                className="w-full rounded-xl border border-[#2e2e2e] bg-[#121212] pl-8 pr-3 py-2 text-xs text-[#fafafa] focus:border-lime-300/60 focus:outline-none"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Tabla TanStack */}
      <div className="overflow-hidden rounded-2xl border border-[#2a2a2a] bg-[#161616]/90">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#262626] bg-[#111] font-mono text-[11px] uppercase text-[#898989]">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const sortable = header.column.getCanSort();
                    return (
                      <th
                        key={header.id}
                        className={`py-3 px-4 ${header.id === 'actions' ? 'text-right' : ''}`}
                      >
                        {header.isPlaceholder ? null : sortable ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className="inline-flex items-center gap-1.5 hover:text-[#fafafa] cursor-pointer"
                          >
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            <ArrowUpDown size={12} className="opacity-60" />
                          </button>
                        ) : (
                          flexRender(header.column.columnDef.header, header.getContext())
                        )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-[#222]">
              {isLoading && articles.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="py-10 text-center text-xs text-[#898989]">
                    Cargando inventario administrativo...
                  </td>
                </tr>
              ) : table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="py-10 text-center text-xs text-[#898989]">
                    No se encontraron artículos con los filtros aplicados.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="hover:bg-white/[0.025] transition-colors">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="py-3 px-4 align-middle">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#262626] bg-[#121212] px-4 py-3 text-xs text-[#9aa694]">
          <span>
            Mostrando <strong className="text-[#fafafa]">{table.getRowModel().rows.length}</strong> de{' '}
            <strong className="text-[#fafafa]">{filteredData.length}</strong> artículos
          </span>

          <div className="flex items-center gap-2">
            <select
              value={table.getState().pagination.pageSize}
              onChange={(e) => table.setPageSize(Number(e.target.value))}
              aria-label="Filas por página"
              className="rounded-lg border border-[#2e2e2e] bg-[#181818] px-2 py-1 text-[11px] text-[#d4d4d4] cursor-pointer"
            >
              {[10, 15, 25, 50].map((size) => (
                <option key={size} value={size}>
                  {size} / pág
                </option>
              ))}
            </select>

            <span className="font-mono text-[11px]">
              {table.getState().pagination.pageIndex + 1} / {Math.max(1, table.getPageCount())}
            </span>

            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="Página anterior"
              className="rounded-lg border border-[#2e2e2e] bg-[#181818] p-1.5 text-[#d4d4d4] hover:border-[#444] disabled:opacity-35 cursor-pointer"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Página siguiente"
              className="rounded-lg border border-[#2e2e2e] bg-[#181818] p-1.5 text-[#d4d4d4] hover:border-[#444] disabled:opacity-35 cursor-pointer"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
