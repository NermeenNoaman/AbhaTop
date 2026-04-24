using AbhaTop.Application.DTOs;
using AbhaTop.Application.DTOs.AbhaTop.Application.DTOs;
using AbhaTop.Domain.Models.Entities;
using AutoMapper;
using static System.Runtime.InteropServices.JavaScript.JSType;

namespace AbhaTop.Application.Mapping
{
    public class MappingProfile : Profile
    {
        public MappingProfile()
        {
            CreateMap<Destination, DestinationResponseDto>()
                    .ForMember(dest => dest.PhotoUrls,
                    opt => opt.MapFrom(src =>
                    src.EntitiesPhotos.Select(p => p.Photo).ToList()));

            CreateMap<CreateDestinationDto, Destination>();
            CreateMap<UpdateDestinationDto, Destination>();

            CreateMap<Festival, FestivalResponseDto>()
                    .ForMember(dest => dest.PhotoUrls,
                    opt => opt.MapFrom(src =>
                    src.EntitiesPhotos.Select(p => p.Photo).ToList()));

            CreateMap<CreateFestivalDto, Festival>();
            CreateMap<UpdateFestivalDto, Festival>();

            CreateMap<Transportation, TransportationResponseDTO>();
            CreateMap<CreateTransportationDTO, Transportation>();
            CreateMap<UpdateTransportationDTO, Transportation>();

            CreateMap<HeritageStay, HeritageStayResponseDto>()
                .ForMember(dest => dest.PhotoUrls,
                opt => opt.MapFrom(src =>
                src.EntitiesPhotos.Select(p => p.Photo).ToList()));

            CreateMap<CreateHeritageStayDto, HeritageStay>();
            CreateMap<UpdateHeritageStayDto, HeritageStay>();

            CreateMap<Equipment, EquipmentResponseDto>()
                .ForMember(dest => dest.PhotoUrls,
                    opt => opt.MapFrom(src =>
                        src.EntitiesPhotos.Select(p => p.Photo).ToList()));

            CreateMap<CreateEquipmentDto, Equipment>();
            CreateMap<UpdateEquipmentDto, Equipment>();

            CreateMap<Cart, CartDTO>().ReverseMap();
            CreateMap<CartItem, CartItemDTO>().ReverseMap();
            CreateMap<Souvenir, SouvenirDTO>().ReverseMap();

        }
    }
}