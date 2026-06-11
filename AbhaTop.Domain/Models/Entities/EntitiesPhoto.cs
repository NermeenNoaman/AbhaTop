using Microsoft.AspNetCore.Mvc.Formatters;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace AbhaTop.Domain.Models.Entities;
public enum EntityType
{
    Destination,
    Festival,
    HeritageStay,
    AbroadDestination
}
public enum MediaType
{
    Image,
    Video
}
public partial class EntitiesPhoto
{
    
    public int Id { get; set; }

    public int EntityId { get; set; }
    [Required]
    public string Title { get; set; } = null!;
    [Required]
    public string Photo { get; set; } = null!;

    public string? Description { get; set; }

    public EntityType EntityType { get; set; } 

    public bool IsDeleted { get; set; }
    public MediaType MediaType { get; set; }

    //public virtual Destination Entity { get; set; } = null!;


    //public virtual HeritageStay Entity1 { get; set; } = null!;

    //public virtual Festival Entity2 { get; set; } = null!;

}
