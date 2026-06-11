using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Models.Entities;
using AutoMapper;
using System;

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
            CreateMap<Festival, FestivalResponseDto>();

            CreateMap<TourPhoto, TourMediaResponseDto>()
                .ForMember(dest => dest.MediaType, opt => opt.MapFrom(src => src.MediaType.ToString()));

            CreateMap<CreateFestivalDto, Festival>()
                .ForSourceMember(src => src.File, opt => opt.DoNotValidate())
                .ForMember(dest => dest.Image, opt => opt.Ignore());

            CreateMap<UpdateFestivalDto, Festival>()
                .ForSourceMember(src => src.File, opt => opt.DoNotValidate())
                .ForMember(dest => dest.Image, opt => opt.Ignore());


            // ─── TRANSPORTATIONS MAPPING ───────────────────────────────────────
            CreateMap<Transportation, TransportationResponseDTO>()
                .ForMember(dest => dest.MainImage, opt => opt.MapFrom(src => src.MainImage));

            CreateMap<CreateTransportationDTO, Transportation>()
                .ForMember(dest => dest.MainImage, opt => opt.Ignore());

            CreateMap<UpdateTransportationDTO, Transportation>();


            // ─── HERITAGE STAYS MAPPING ────────────────────────────────────────
            CreateMap<HeritageStay, HeritageStayResponseDto>();

            CreateMap<CreateHeritageStayDto, HeritageStay>()
                .ForMember(dest => dest.MainImage, opt => opt.Ignore());

            CreateMap<UpdateHeritageStayDto, HeritageStay>()
                .ForMember(dest => dest.MainImage, opt => opt.Ignore())
                .ForMember(dest => dest.IsDeleted, opt => opt.Ignore())
                .ForMember(dest => dest.Id, opt => opt.Ignore());


            // ─── SAFE CART MAPPING (PREVENT CIRCULAR REFERENCE LOOPS) ──────────
            // 💡 تم كسر الحلقة التكرارية هنا عن طريق المابينج المباشر للأبناء وتجاهل الـ Navigation properties المرجعية
            CreateMap<Cart, CartDTO>()
                .ForMember(dest => dest.CartItems, opt => opt.MapFrom(src => src.CartItems));

            CreateMap<CartItem, CartItemDTO>()
                .ForMember(dest => dest.ProductNameAr, opt => opt.Ignore())
                .ForMember(dest => dest.ProductNameEn, opt => opt.Ignore())
                .ForMember(dest => dest.ProductImage, opt => opt.Ignore());

            CreateMap<CartItemDTO, CartItem>();
            CreateMap<CartDTO, Cart>();


            // ─── SOUVENIRS MAPPING ─────────────────────────────────────────────
            CreateMap<Souvenir, SouvenirDTO>()
                .ForMember(dest => dest.MainImage, opt => opt.MapFrom(src => src.MainImage));

            CreateMap<CreateSouvenirDto, Souvenir>()
                .ForMember(dest => dest.MainImage, opt => opt.Ignore());

            CreateMap<SouvenirDTO, Souvenir>();


            // ─── OTHER MAPPINGS ────────────────────────────────────────────────
            CreateMap<Equipment, EquipmentResponseDto>();
            CreateMap<CreateEquipmentDto, Equipment>();
            CreateMap<UpdateEquipmentDto, Equipment>();
            CreateMap<TourPhoto, TourPhotoResponseDto>();

            CreateMap<EntitiesPhoto, PhotoResponseDto>()
                .ForMember(dest => dest.PhotoUrl, opt => opt.MapFrom(src => src.Photo));

            CreateMap<TourPhoto, TourPhotoResponseDto>()
                 .ForMember(dest => dest.MediaUrl, opt => opt.MapFrom(src => src.Photo));

            CreateMap<Review, ReviewResponseDto>();

            CreateMap<ReviewToken, ReviewInvitationDto>()
                .ForMember(dest => dest.BookingNumber, opt => opt.MapFrom(src => src.BookingNumber))
                .ForMember(dest => dest.IsExpired, opt => opt.MapFrom(src => src.ExpiresAt < DateTime.UtcNow))
                .ForMember(dest => dest.IsUsed, opt => opt.MapFrom(src => src.IsUsed))
                .ForMember(dest => dest.DestinationName, opt => opt.Ignore())
                .ForMember(dest => dest.HasGuide, opt => opt.Ignore());


            // ─── ABROAD DESTINATIONS MAPPING ──────────────────────────────────────────
            CreateMap<AbroadDestination, AbroadDestinationResponseDto>()
                .ForMember(dest => dest.ActivitiesAr, opt => opt.Ignore())
                .ForMember(dest => dest.ActivitiesEn, opt => opt.Ignore())
                .ForMember(dest => dest.MediaGallery, opt => opt.Ignore());

            CreateMap<CreateAbroadDestinationDto, AbroadDestination>()
                .ForMember(dest => dest.MainPhoto, opt => opt.Ignore())
                .ForMember(dest => dest.ActivitiesAr, opt => opt.Ignore())
                .ForMember(dest => dest.ActivitiesEn, opt => opt.Ignore())
                .ForMember(dest => dest.isDeleted, opt => opt.Ignore());

            CreateMap<UpdateAbroadDestinationDto, AbroadDestination>()
                .ForMember(dest => dest.MainPhoto, opt => opt.Ignore())
                .ForMember(dest => dest.ActivitiesAr, opt => opt.Ignore())
                .ForMember(dest => dest.ActivitiesEn, opt => opt.Ignore())
                .ForMember(dest => dest.isDeleted, opt => opt.Ignore())
                .ForMember(dest => dest.id, opt => opt.Ignore());
        }
    }
}