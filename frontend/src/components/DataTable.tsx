'use client';
import React, { useState, useMemo } from 'react';

interface Column {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (value: any, row: any) => React.ReactNode;
}

interface DataTableProps {
  columns: Column[];
  data: any[];
  searchable?: boolean;
  searchKeys?: string[];
  pageSize?: number;
}

export default function DataTable({ 
  columns, 
  data, 
  searchable = true, 
  searchKeys = [], 
  pageSize = 20 
}: DataTableProps) {
  const [search, setSearch] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const filteredData = useMemo(() => {
    let result = [...data];

    // Search
    if (search && searchKeys.length > 0) {
      result = result.filter(item => 
        searchKeys.some(key => 
          String(item[key] || '').toLowerCase().includes(search.toLowerCase())
        )
      );
    }

    // Sort
    if (sortConfig) {
      result.sort((a, b) => {
        if (a[sortConfig.key] < b[sortConfig.key]) return sortConfig.direction === 'asc' ? -1 : 1;
        if (a[sortConfig.key] > b[sortConfig.key]) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [data, search, searchKeys, sortConfig]);

  const totalPages = Math.ceil(filteredData.length / pageSize);
  const paginatedData = filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  return (
    <div className="w-full bg-canvas-card border border-hairline rounded overflow-hidden font-mono uppercase">
      {/* Search Header */}
      {searchable && (
        <div className="p-4 border-b border-hairline flex justify-between items-center">
          <input
            type="text"
            aria-label="Filter table data"
            placeholder="FILTER DATA..."
            className="bg-canvas-soft/40 border border-white/20 px-3 py-1.5 text-xs text-accent-breeze focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze focus:border-hairline/50 w-full max-w-xs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="text-[11px] text-body-mid font-normal ml-4">
            ENTRIES: {filteredData.length}
          </div>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[11px]">
          <thead className="bg-white/5 border-b border-hairline">
            <tr>
              {columns.map((col) => (
                <th 
                  key={col.key}
                  onClick={() => col.sortable && handleSort(col.key)}
                  className={`px-4 py-3 font-normal tracking-tighter cursor-pointer select-none transition-colors hover:bg-canvas-soft ${col.sortable ? 'group' : ''}`}
                >
                  <div className="flex items-center gap-2">
                    {col.label}
                    {col.sortable && (
                      <span className="text-[11px] opacity-20 group-hover:opacity-100">
                        {sortConfig?.key === col.key ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {paginatedData.length > 0 ? (
              paginatedData.map((row, i) => (
                <tr key={i} className="hover:bg-white/[0.02] transition-colors group">
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3 align-top">
                      {col.render ? col.render(row[col.key], row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center text-body-mid italic">
                  NO MATCHING RECORDS FOUND
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="p-4 border-t border-hairline flex justify-between items-center bg-canvas-soft/20">
          <div className="text-[11px] text-body-mid">
            PAGE {currentPage} OF {totalPages}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 border border-hairline text-[11px] hover:bg-canvas-soft disabled:opacity-30"
            >
              PREVIOUS
            </button>
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1 border border-hairline text-[11px] hover:bg-canvas-soft disabled:opacity-30"
            >
              NEXT
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
