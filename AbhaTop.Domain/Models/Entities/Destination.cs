using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations.Schema;

namespace AbhaTop.Domain.Models.Entities
{
    public partial class Destination
    {
        public int Id { get; set; }

        public string TitleAr { get; set; } = null!;

        public string LocationAr { get; set; } = null!;

        public string DescriptionAr { get; set; } = null!;

        public string? MainPhoto { get; set; } = null!;

        public decimal Price { get; set; }

        public bool IsDeleted { get; set; }

        public string TitleEn { get; set; } = null!;

        public string DescriptionEn { get; set; } = null!;

        public string LocationEn { get; set; } = null!;

        public int? DurationInDays { get; set; }

        public int GuideId { get; set; }

        public string? Activities { get; set; }

        [ForeignKey("GuideId")]
        public virtual Guide Guide { get; set; } = null!;
    }
}