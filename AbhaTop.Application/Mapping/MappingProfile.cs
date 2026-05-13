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
            //CreateMap<Destination, DestinationResponseDto>()
            //        .ForMember(dest => dest.PhotoUrls,
            //        opt => opt.MapFrom(src =>
            //        src.EntitiesPhotos.Select(p => p.Photo).ToList()));

            CreateMap<Destination, DestinationResponseDto>()
                .ForMember(dest => dest.PhotoUrls, opt => opt.Ignore());

            CreateMap<CreateDestinationDto, Destination>();
            CreateMap<UpdateDestinationDto, Destination>();

            //CreateMap<Festival, FestivalResponseDto>()
            //    .ForMember(fest => fest.PhotoUrls,
            //        opt => opt.MapFrom(src =>
            //        src.EntitiesPhotos.Select(p => p.Photo).ToList()));

            CreateMap<Festival, FestivalResponseDto>()
                .ForMember(fest => fest.PhotoUrls, opt => opt.Ignore());


            CreateMap<CreateFestivalDto, Festival>();
            CreateMap<UpdateFestivalDto, Festival>();

            CreateMap<Transportation, TransportationResponseDTO>();
            CreateMap<CreateTransportationDTO, Transportation>();
            CreateMap<UpdateTransportationDTO, Transportation>();

            //CreateMap<HeritageStay, HeritageStayResponseDto>()
            //    .ForMember(her => her.PhotoUrls,
            //    opt => opt.MapFrom(src =>
            //    src.EntitiesPhotos.Select(p => p.Photo).ToList()));

            CreateMap<HeritageStay, HeritageStayResponseDto>()
                .ForMember(her => her.PhotoUrls, opt => opt.Ignore());

            CreateMap<CreateHeritageStayDto, HeritageStay>();
            CreateMap<UpdateHeritageStayDto, HeritageStay>();

            CreateMap<Equipment, EquipmentResponseDto>();
            CreateMap<CreateEquipmentDto, Equipment>();
            CreateMap<UpdateEquipmentDto, Equipment>();

            CreateMap<EntitiesPhoto, PhotoResponseDto>()
                .ForMember(dest => dest.PhotoUrl, opt => opt.MapFrom(src => src.Photo));

            CreateMap<TourPhoto, TourPhotoResponseDto>()
                 .ForMember(dest => dest.MediaUrl, opt => opt.MapFrom(src => src.Photo));

            CreateMap<Cart, CartDTO>().ReverseMap();
            CreateMap<CartItem, CartItemDTO>().ReverseMap();
            CreateMap<Souvenir, SouvenirDTO>().ReverseMap();

        }
    }
}