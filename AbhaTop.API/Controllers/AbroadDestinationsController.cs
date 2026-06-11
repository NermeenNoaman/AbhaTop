
   using AbhaTop.Application.DTOs;
    using AbhaTop.Domain.Interfaces;
    using AbhaTop.Domain.Models.Entities;
    using AbhaTop.Domain.QueryParameters;
    using AbhaTop.Infrastructure.Data;
    using AutoMapper;
    using Microsoft.AspNetCore.Authorization;
    using Microsoft.AspNetCore.Mvc;
    using Microsoft.EntityFrameworkCore;
    using System.Collections.Generic;
    using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;

    namespace AbhaTop.API.Controllers
    {
        [Route("api/[controller]")]
        [ApiController]
        public class AbroadDestinationsController : ControllerBase
        {
            private readonly IAbroadDestinationRepository _repo;
            private readonly IMapper _mapper;
            private readonly IEntityPhotoRepository _photoRepo;
            private readonly IFileUploadService _fileUpload;
            private readonly ApplicationDbContext _context;

        public AbroadDestinationsController(
                IAbroadDestinationRepository repo,
                IMapper mapper,
                IEntityPhotoRepository photoRepo,
                IFileUploadService fileUpload,
                ApplicationDbContext context)
            {
                _repo = repo;
                _mapper = mapper;
                _photoRepo = photoRepo;
                _fileUpload = fileUpload;
                _context = context;
        }

            // 1. GET ALL
            [HttpGet]
            [AllowAnonymous]
            public async Task<IActionResult> GetAll([FromQuery] DestinationQueryParameters parameters)
            {
                var result = await _repo.GetAllAsync(parameters);

                var dtos = result.Data.Select(d =>
                {
                    var dto = _mapper.Map<AbroadDestinationResponseDto>(d);

                    dto.ActivitiesAr = !string.IsNullOrEmpty(d.ActivitiesAr)
                        ? d.ActivitiesAr.Split(", ").ToList()
                        : new List<string>();

                    dto.ActivitiesEn = !string.IsNullOrEmpty(d.ActivitiesEn)
                        ? d.ActivitiesEn.Split(", ").ToList()
                        : new List<string>();

                    return dto;
                }).ToList();

                var pagedResult = new PagedResult<AbroadDestinationResponseDto>
                {
                    Data = dtos,
                    TotalCount = result.TotalCount,
                    PageNumber = parameters.PageNumber,
                    PageSize = parameters.PageSize
                };

                return Ok(pagedResult);
            }

            // 2. GET BY ID
            [HttpGet("{id}")]
            [AllowAnonymous]
            public async Task<IActionResult> GetById(int id)
            {
                var destination = await _repo.GetByIdAsync(id);
                if (destination is null)
                    return NotFound($"AbroadDestination with ID {id} not found.");

                var dto = _mapper.Map<AbroadDestinationResponseDto>(destination);

                dto.ActivitiesAr = !string.IsNullOrEmpty(destination.ActivitiesAr)
                    ? destination.ActivitiesAr.Split(", ").ToList()
                    : new List<string>();

                dto.ActivitiesEn = !string.IsNullOrEmpty(destination.ActivitiesEn)
                    ? destination.ActivitiesEn.Split(", ").ToList()
                    : new List<string>();

                var photos = await _photoRepo.GetByEntityAsync(id, EntityType.AbroadDestination);
                dto.MediaGallery = photos.Select(m => new PhotoResponseDto
                {
                    Id = m.Id,
                    Title = m.Title,
                    PhotoUrl = m.Photo,
                    Description = m.Description,
                    EntityType = m.EntityType,
                    EntityId = m.EntityId
                }).ToList();

                return Ok(dto);
            }

            // 3. CREATE
            [HttpPost]
            //[Authorize(Roles = "Admin,Employee")]
            public async Task<IActionResult> Create([FromForm] CreateAbroadDestinationDto dto)
            {
                if (dto.PhotoFile is null)
                    return BadRequest("Main photo is required.");

                var destination = _mapper.Map<AbroadDestination>(dto);

                if (dto.ActivitiesAr != null && dto.ActivitiesAr.Any())
                    destination.ActivitiesAr = string.Join(", ", dto.ActivitiesAr);

                if (dto.ActivitiesEn != null && dto.ActivitiesEn.Any())
                    destination.ActivitiesEn = string.Join(", ", dto.ActivitiesEn);

                var contentType = dto.PhotoFile.ContentType.ToLower();
                destination.MainPhoto = contentType.Contains("video")
                    ? await _fileUpload.UploadVideoAsync(dto.PhotoFile)
                    : await _fileUpload.UploadImageAsync(dto.PhotoFile);

                await _repo.AddAsync(destination);

                var responseDto = _mapper.Map<AbroadDestinationResponseDto>(destination);
                responseDto.ActivitiesAr = dto.ActivitiesAr;
                responseDto.ActivitiesEn = dto.ActivitiesEn;

                return Ok(responseDto);
            }

            // 4. UPDATE
            [HttpPut("{id}")]
            //[Authorize(Roles = "Admin,Employee")]
            public async Task<IActionResult> Update(int id, [FromForm] UpdateAbroadDestinationDto dto)
            {
                var destination = await _repo.GetByIdAsync(id);
                if (destination is null)
                    return NotFound($"AbroadDestination with ID {id} not found.");

                string oldMediaUrl = destination.MainPhoto ?? "";

                _mapper.Map(dto, destination);

                if (dto.ActivitiesAr != null)
                    destination.ActivitiesAr = string.Join(", ", dto.ActivitiesAr);

                if (dto.ActivitiesEn != null)
                    destination.ActivitiesEn = string.Join(", ", dto.ActivitiesEn);

                if (dto.PhotoFile != null)
                {
                    if (!string.IsNullOrEmpty(oldMediaUrl))
                    {
                        if (oldMediaUrl.Contains("cloudinary.com"))
                            await _fileUpload.DeleteVideoAsync(oldMediaUrl);
                        else
                            await _fileUpload.DeleteImageAsync(oldMediaUrl);
                    }

                    var contentType = dto.PhotoFile.ContentType.ToLower();
                    destination.MainPhoto = contentType.Contains("video")
                        ? await _fileUpload.UploadVideoAsync(dto.PhotoFile)
                        : await _fileUpload.UploadImageAsync(dto.PhotoFile);
                }
                else
                {
                    destination.MainPhoto = oldMediaUrl;
                }

                _repo.Update(destination);

                var responseDto = _mapper.Map<AbroadDestinationResponseDto>(destination);
                responseDto.ActivitiesAr = dto.ActivitiesAr;
                responseDto.ActivitiesEn = dto.ActivitiesEn;

                return Ok(responseDto);
            }

            // 5. DELETE
            [HttpDelete("{id}")]
            //[Authorize(Roles = "Admin,Employee")]
            public async Task<IActionResult> Delete(int id)
            {
                var destination = await _repo.GetByIdAsync(id);
                if (destination is null)
                    return NotFound();


                destination.isDeleted = true;
                _repo.Update(destination);

                return Ok(new { Message = "AbroadDestination cleanly deleted." });
            }

            // 6. GET DELETED
            [HttpGet("deleted")]
            //[Authorize(Roles = "Admin,Employee")]
            public async Task<IActionResult> GetDeleted(int id)
            {
            var data = await _context.AbroadDestinations
                .IgnoreQueryFilters()
                .Where(d => d.isDeleted)
                .ToListAsync();
            return Ok(_mapper.Map<IEnumerable<AbroadDestinationResponseDto>>(data));
            }


            [HttpPatch("{id:int}/restore")]
            //[Authorize(Roles = "Admin,Employee")]
            public async Task<IActionResult> Restore(int id)
            {
            
                var destination = await _context.AbroadDestinations
                    .IgnoreQueryFilters()
                    .FirstOrDefaultAsync(d => d.id == id && d.isDeleted);

                if (destination == null) return NotFound();
             
                    destination.isDeleted = false;
                    _repo.Update(destination);
                    return Ok(new { Message = "Destination restored successfully." });
            

            }
            // ─── Photos APIs ───────────────────────────────────────

            [HttpGet("{id:int}/photos")]
            [AllowAnonymous]
            public async Task<IActionResult> GetPhotos(int id)
            {
                var photos = await _photoRepo.GetByEntityAsync(id, EntityType.AbroadDestination);
                return Ok(_mapper.Map<IEnumerable<PhotoResponseDto>>(photos));
            }

            [HttpPost("{id:int}/media")]
            [RequestSizeLimit(100 * 1024 * 1024)]
            //[Authorize(Roles = "Admin,Employee")]
            public async Task<IActionResult> UploadMedia(int id, [FromForm] PhotoUploadDto dto)
            {
                string url;
                MediaType mediaType;

                if (dto.File.ContentType.StartsWith("video/"))
                {
                    url = await _fileUpload.UploadVideoAsync(dto.File);
                    mediaType = MediaType.Video;
                }
                else if (dto.File.ContentType.StartsWith("image/"))
                {
                    url = await _fileUpload.UploadImageAsync(dto.File);
                    mediaType = MediaType.Image;
                }
                else
                {
                    return BadRequest("Invalid file type. Only images and videos are allowed.");
                }

                var media = new EntitiesPhoto
                {
                    EntityId = id,
                    EntityType = EntityType.AbroadDestination,
                    Title = dto.Title,
                    Photo = url,
                    Description = dto.Description,
                    MediaType = mediaType,
                    IsDeleted = false
                };

                await _photoRepo.AddAsync(media);

                return CreatedAtAction(nameof(GetPhotos),
                    new { id },
                    _mapper.Map<PhotoResponseDto>(media));
            }

            [HttpDelete("{id:int}/media/{mediaId:int}")]
            //[Authorize(Roles = "Admin,Employee")]
            public async Task<IActionResult> DeleteMedia(int id, int mediaId)
            {
                var media = await _photoRepo.GetByIdAsync(mediaId);
                if (media == null || media.EntityId != id || media.EntityType != EntityType.AbroadDestination)
                    return NotFound("Media not found.");

                if (media.MediaType == MediaType.Video)
                    await _fileUpload.DeleteVideoAsync(media.Photo);
                else
                    await _fileUpload.DeleteImageAsync(media.Photo);

                _photoRepo.Delete(media);
                return NoContent();
            }
        }
    }

