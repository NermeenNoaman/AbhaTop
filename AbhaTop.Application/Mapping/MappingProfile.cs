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
            // ─── DESTINATIONS MAPPING ──────────────────────────────────────────
            
            CreateMap<Destination, DestinationResponseDto>()
                .ForMember(dest => dest.Activities, opt => opt.Ignore())
                .ForMember(dest => dest.GuideNameAr, opt => opt.MapFrom(src => src.Guide.NameAr ?? ""))
                .ForMember(dest => dest.GuideNameEn, opt => opt.MapFrom(src => !string.IsNullOrEmpty(src.Guide.NameEn) ? src.Guide.NameEn : src.Guide.NameAr ?? ""))
                .ForMember(dest => dest.GuidePhoto, opt => opt.MapFrom(src => src.Guide.ProfilePhoto));

            CreateMap<CreateDestinationDto, Destination>()
                .ForMember(dest => dest.MainPhoto, opt => opt.Ignore());

            CreateMap<UpdateDestinationDto, Destination>()
                .ForMember(dest => dest.MainPhoto, opt => opt.Ignore())
                .ForMember(dest => dest.GuideId, opt => opt.Ignore())
                .ForMember(dest => dest.IsDeleted, opt => opt.Ignore())
                .ForMember(dest => dest.Id, opt => opt.Ignore());


            // ─── FESTIVALS MAPPING ─────────────────────────────────────────────
            // ✅ تم تنظيف الـ PhotoUrls المكسور
            CreateMap<Festival, FestivalResponseDto>();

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


            // ─── HERITAGE STAYS MAPPING ────────────────────────────────────────
            // ✅ تم تنظيف الـ PhotoUrls المكسور
            CreateMap<HeritageStay, HeritageStayResponseDto>();

            // Create Mapping
            CreateMap<CreateHeritageStayDto, HeritageStay>()
                .ForMember(dest => dest.MainImage, opt => opt.Ignore());
            CreateMap<UpdateHeritageStayDto, HeritageStay>()
                .ForMember(dest => dest.MainImage, opt => opt.Ignore()) // ✅ مش هيمسح الصورة القديمة
                .ForMember(dest => dest.IsDeleted, opt => opt.Ignore())
                .ForMember(dest => dest.Id, opt => opt.Ignore());

            // ─── OTHER MAPPINGS ────────────────────────────────────────────────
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

            CreateMap<Review, ReviewResponseDto>();

            CreateMap<ReviewToken, ReviewInvitationDto>()
                .ForMember(dest => dest.BookingNumber, opt => opt.MapFrom(src => src.BookingNumber))
                .ForMember(dest => dest.IsExpired, opt => opt.MapFrom(src => src.ExpiresAt < DateTime.UtcNow))
                .ForMember(dest => dest.IsUsed, opt => opt.MapFrom(src => src.IsUsed))
                .ForMember(dest => dest.DestinationName, opt => opt.Ignore())   // هنملاها يدوي في الـ Service
                .ForMember(dest => dest.HasGuide, opt => opt.Ignore());  // هنملاها يدوي في الـ Service
        }
    }
}