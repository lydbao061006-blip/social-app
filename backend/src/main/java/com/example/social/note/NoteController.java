package com.example.social.note;

import com.example.social.common.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/notes")
@RequiredArgsConstructor
public class NoteController {

    private final NoteService noteService;

    @GetMapping
    public List<NoteService.NoteDto> list(Principal p) {
        return noteService.list(p.getName());
    }

    @PostMapping
    public NoteService.NoteDto create(@RequestBody NoteService.CreateNoteRequest req, Principal p) {
        return noteService.create(p.getName(), req);
    }

    @DeleteMapping("/mine")
    public ApiResponse<Void> deleteMine(Principal p) {
        noteService.deleteMine(p.getName());
        return ApiResponse.message("Da xoa ghi chu");
    }
}
