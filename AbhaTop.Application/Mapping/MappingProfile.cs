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
            CreateMap<CreateDestinationDto, Destination>()
                 .ForSourceMember(src => src.PhotoFile, opt => opt.DoNotValidate())
                 .ForMember(dest => dest.MainPhoto, opt => opt.Ignore());

            CreateMap<UpdateDestinationDto, Destination>()
                .ForSourceMember(src => src.PhotoFile, opt => opt.DoNotValidate())
                .ForMember(dest => dest.MainPhoto, opt => opt.Ignore());

            CreateMap<Destination, DestinationResponseDto>();

            // في ملف MappingProfile.cs
            CreateMap<Festival, FestivalResponseDto>()
                .ForMember(dest => dest.PhotoUrls,
                    opt => opt.MapFrom(src =>
                        src.EntitiesPhotos.Select(p => p.Photo).ToList()))
                // السطر ده عشان نضمن إن الـ Image بتتنقل من الـ Entity للـ DTO
                .ForMember(dest => dest.Image, opt => opt.MapFrom(src => src.Image));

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

            // Response Mapping
            CreateMap<HeritageStay, HeritageStayResponseDto>()
                .ForMember(dest => dest.MainImage, opt => opt.MapFrom(src => src.MainImage))
                .ForMember(dest => dest.PhotoUrls, opt => opt.MapFrom(src => src.EntitiesPhotos.Select(p => p.Photo).ToList()));

            // Create Mapping
            CreateMap<CreateHeritageStayDto, HeritageStay>()
                .ForMember(dest => dest.MainImage, opt => opt.Ignore());
            CreateMap<UpdateHeritageStayDto, HeritageStay>();

            CreateMap<Equipment, EquipmentResponseDto>()
               .ForMember(dest => dest.PhotoUrls,
               opt => opt.MapFrom(src =>
               src.EntitiesPhotos.Select(p => p.Photo).ToList()));

            CreateMap<CreateEquipmentDto, Equipment>()
               .ForSourceMember(src => src.PhotoFile, opt => opt.DoNotValidate())
               .ForMember(dest => dest.MainImage, opt => opt.Ignore());

            CreateMap<UpdateEquipmentDto, Equipment>()
               .ForSourceMember(src => src.PhotoFile, opt => opt.DoNotValidate())
               .ForMember(dest => dest.MainImage, opt => opt.Ignore());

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