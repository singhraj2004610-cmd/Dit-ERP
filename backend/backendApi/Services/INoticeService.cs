using backendApi.DTOs;

namespace backendApi.Services;

public interface INoticeService
{

    Task<List<NoticeResponseDto>> GetAllAsync(
    NoticeActor actor
);

Task<NoticeResponseDto?> GetByIdAsync(
    int noticeId,
    NoticeActor actor
);
    Task<NoticeResponseDto> CreateAsync(
        NoticeCreateDto dto,
        NoticeActor actor

    );

    Task<NoticeResponseDto?> UpdateAsync(
        int noticeId,
        NoticeUpdateDto dto,
        NoticeActor actor
    );

    Task<bool> DeleteAsync(
        int noticeId,
        NoticeActor actor
    );
}