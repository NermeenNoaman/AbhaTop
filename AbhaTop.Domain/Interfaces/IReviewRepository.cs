using AbhaTop.Domain.Models.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Domain.Interfaces;

public interface IReviewRepository
{
    Task<bool> HasReviewForBookingAsync(int bookingNumber);
    Task AddReviewAsync(Review review);
    Task<ReviewToken?> GetTokenAsync(string token);
    Task AddTokenAsync(ReviewToken token);
    Task<List<Review>> GetDestinationReviewsAsync(int destinationId); // ← جديد
    Task SaveChangesAsync();
}
