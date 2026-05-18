using AbhaTop.Application.DTOs;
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

            CreateMap<Destination, DestinationResponseDto>();

            //CreateMap<Festival, FestivalResponseDto>()
            //    .ForMember(fest => fest.PhotoUrls,
            //        opt => opt.MapFrom(src =>
            //        src.EntitiesPhotos.Select(p => p.Photo).ToList()));

            CreateMap<Festival, FestivalResponseDto>()
                .ForMember(fest => fest.PhotoUrls, opt => opt.Ignore());

            CreateMap<TourPhoto, TourMediaResponseDto>()
    .ForMember(dest => dest.MediaType, opt => opt.MapFrom(src => src.MediaType.ToString()));


            CreateMap<CreateFestivalDto, Festival>()
                .ForSourceMember(src => src.File, opt => opt.DoNotValidate())
                .ForMember(dest => dest.Image, opt => opt.Ignore());

            CreateMap<UpdateFestivalDto, Festival>()
                .ForSourceMember(src => src.File, opt => opt.DoNotValidate())
                .ForMember(dest => dest.Image, opt => opt.Ignore());

            // Response Mapping
            CreateMap<Transportation, TransportationResponseDTO>()
                .ForMember(dest => dest.MainImage, opt => opt.MapFrom(src => src.MainImage));

            // Create Mapping (تجاهل الصورة النصية وقت الكريت)
            CreateMap<CreateTransportationDTO, Transportation>()
                .ForMember(dest => dest.MainImage, opt => opt.Ignore());
            CreateMap<UpdateTransportationDTO, Transportation>();

            //CreateMap<HeritageStay, HeritageStayResponseDto>()
            //    .ForMember(her => her.PhotoUrls,
            //    opt => opt.MapFrom(src =>
            //    src.EntitiesPhotos.Select(p => p.Photo).ToList()));

            CreateMap<HeritageStay, HeritageStayResponseDto>()
                .ForMember(her => her.PhotoUrls, opt => opt.Ignore());

            // Create Mapping
            CreateMap<CreateHeritageStayDto, HeritageStay>()
                .ForMember(dest => dest.MainImage, opt => opt.Ignore());
            CreateMap<UpdateHeritageStayDto, HeritageStay>();

            CreateMap<Equipment, EquipmentResponseDto>();
            CreateMap<CreateEquipmentDto, Equipment>();
            CreateMap<UpdateEquipmentDto, Equipment>();
            CreateMap<TourPhoto, TourPhotoResponseDto>();
            CreateMap<TourPhoto, TourMediaResponseDto>();

            CreateMap<EntitiesPhoto, PhotoResponseDto>()
                .ForMember(dest => dest.PhotoUrl, opt => opt.MapFrom(src => src.Photo));

            CreateMap<TourPhoto, TourPhotoResponseDto>()
                 .ForMember(dest => dest.MediaUrl, opt => opt.MapFrom(src => src.Photo));

            CreateMap<Cart, CartDTO>().ReverseMap();
            CreateMap<CartItem, CartItemDTO>().ReverseMap();
            CreateMap<Souvenir, SouvenirDTO>().ReverseMap();

            // Response Mapping
            CreateMap<Souvenir, SouvenirDTO>()
                .ForMember(dest => dest.MainImage, opt => opt.MapFrom(src => src.MainImage));

            // Create Mapping (تجاهل النص وقت الإدخال)
            CreateMap<CreateSouvenirDto, Souvenir>()
                .ForMember(dest => dest.MainImage, opt => opt.Ignore());

        }
    }
}