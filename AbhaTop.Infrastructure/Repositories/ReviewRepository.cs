using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace AbhaTop.Infrastructure.Repositories;

public class ReviewRepository : IReviewRepository
{
    private readonly ApplicationDbContext _context;

    public ReviewRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<bool> HasReviewForBookingAsync(int bookingNumber)
    {
        return await _context.Reviews
            .AnyAsync(r => r.BookingNumber == bookingNumber);
    }

    public async Task AddReviewAsync(Review review)
    {
        await _context.Reviews.AddAsync(review);
    }

    public async Task<ReviewToken?> GetTokenAsync(string token)
    {
        return await _context.ReviewTokens
            .Include(t => t.BookingNumberNavigation)
                .ThenInclude(b => b.BookingDetails)
                .ThenInclude(bd => bd.Guide)
            .Include(t => t.BookingNumberNavigation)
                .ThenInclude(b => b.User)
            .FirstOrDefaultAsync(t => t.Token == token);
    }

    public async Task AddTokenAsync(ReviewToken token)
    {
        await _context.ReviewTokens.AddAsync(token);
    }
    public async Task<List<Review>> GetDestinationReviewsAsync(int destinationId)
    {
        return await _context.Reviews
            .Include(r => r.User)
            .Include(r => r.BookingNumberNavigation)
                .ThenInclude(b => b.BookingDetails)
            .Where(r => r.BookingNumberNavigation.BookingDetails
                .Any(d => d.EntityType == BookingEntityType.Destination
                       && d.EntityId == destinationId))
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();
    }

    public async Task SaveChangesAsync()
    {
        await _context.SaveChangesAsync();
    }
}