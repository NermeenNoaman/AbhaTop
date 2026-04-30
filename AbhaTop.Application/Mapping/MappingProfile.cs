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
            CreateMap<CreateDestinationDto, Destination>()
                 .ForSourceMember(src => src.PhotoFile, opt => opt.DoNotValidate())
                 .ForMember(dest => dest.MainPhoto, opt => opt.Ignore());

            CreateMap<UpdateDestinationDto, Destination>()
                .ForSourceMember(src => src.PhotoFile, opt => opt.DoNotValidate())
                .ForMember(dest => dest.MainPhoto, opt => opt.Ignore());

            CreateMap<Festival, FestivalResponseDto>()
                .ForMember(dest => dest.PhotoUrls,
                    opt => opt.MapFrom(src =>
            src.EntitiesPhotos.Select(p => p.Photo).ToList()));

            CreateMap<CreateFestivalDto, Festival>()
                .ForSourceMember(src => src.File, opt => opt.DoNotValidate())
                .ForMember(dest => dest.Image, opt => opt.Ignore());

            CreateMap<UpdateFestivalDto, Festival>()
                .ForSourceMember(src => src.File, opt => opt.DoNotValidate())
                .ForMember(dest => dest.Image, opt => opt.Ignore());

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

            CreateMap<CreateEquipmentDto, Equipment>()
               .ForSourceMember(src => src.PhotoFile, opt => opt.DoNotValidate())
               .ForMember(dest => dest.MainImage, opt => opt.Ignore());

            CreateMap<UpdateEquipmentDto, Equipment>()
               .ForSourceMember(src => src.PhotoFile, opt => opt.DoNotValidate())
               .ForMember(dest => dest.MainImage, opt => opt.Ignore());

            CreateMap<Cart, CartDTO>().ReverseMap();
            CreateMap<CartItem, CartItemDTO>().ReverseMap();
            CreateMap<Souvenir, SouvenirDTO>().ReverseMap();

        }
    }
}