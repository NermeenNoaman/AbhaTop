using AbhaTop.Application.DTOs;
using AbhaTop.Application.DTOs.AbhaTop.Application.DTOs;
using AbhaTop.Domain.Entities;
using AbhaTop.Infrastructure.Data;
using AutoMapper;
using static System.Runtime.InteropServices.JavaScript.JSType;

namespace AbhaTop.Application.Mapping
{
    public class MappingProfile : Profile
    {
        public MappingProfile()
        {
            CreateMap<Destination, DestinationDTO>().ReverseMap();
            CreateMap<Cart, CartDTO>().ReverseMap();
            CreateMap<CartItem, CartItemDTO>().ReverseMap();
            CreateMap<Souvenir, SouvenirDTO>().ReverseMap();

        }
    }
}