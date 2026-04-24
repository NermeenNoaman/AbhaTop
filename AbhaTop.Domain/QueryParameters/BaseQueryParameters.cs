using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Domain.QueryParameters
{
    public class BaseQueryParameters
    {
        // ── Pagination ──────────────────────────────────
        private int _pageSize = 10;
        private const int MaxPageSize = 50;

        public int PageNumber { get; set; } = 1;
        public int PageSize
        {
            get => _pageSize;
            set => _pageSize = value > MaxPageSize ? MaxPageSize : value;
        }

        // ── Search ──────────────────────────────────────
        public string? SearchTerm { get; set; }

        // ── Sorting ─────────────────────────────────────
        public string? SortBy { get; set; }
        public string? Lang { get; set; } = "ar"; // default Arabic
        public bool IsDescending { get; set; } = false;
    }
}
